const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { aggregateRoadIssues } = require('./aggregation');

const PORT = Number(process.env.PORT) || 8787;
const DATA_DIRECTORY = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIRECTORY, 'events.json');

function ensureDataFile() {
  fs.mkdirSync(DATA_DIRECTORY, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]\n');
}

function readEvents() {
  ensureDataFile();
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeEvents(events) {
  ensureDataFile();
  fs.writeFileSync(DATA_FILE, `${JSON.stringify(events, null, 2)}\n`);
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  response.end(JSON.stringify(payload));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) reject(new Error('Request body too large'));
    });
    request.on('end', () => resolve(body));
    request.on('error', reject);
  });
}

function normalizeEvent(event) {
  if (!event || typeof event.id !== 'string') return null;
  if (!Number.isFinite(event.magnitude)) return null;

  const timestamp = new Date(event.timestamp);
  if (Number.isNaN(timestamp.getTime())) return null;

  return {
    id: event.id,
    timestamp: timestamp.toISOString(),
    magnitude: Number(event.magnitude),
    severity: ['Low', 'Medium', 'High'].includes(event.severity)
      ? event.severity
      : 'Low',
    speedKmh: Number.isFinite(event.speedKmh) ? Number(event.speedKmh) : null,
    latitude: Number.isFinite(event.latitude) ? Number(event.latitude) : null,
    longitude: Number.isFinite(event.longitude) ? Number(event.longitude) : null,
  };
}

const server = http.createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    sendJson(response, 204, {});
    return;
  }

  if (request.method === 'GET' && request.url === '/health') {
    sendJson(response, 200, { status: 'ok' });
    return;
  }

  if (request.method === 'GET' && request.url === '/api/events') {
    sendJson(response, 200, { events: readEvents() });
    return;
  }

  if (request.method === 'GET' && request.url === '/api/road-issues') {
    sendJson(response, 200, { issues: aggregateRoadIssues(readEvents()) });
    return;
  }

  if (request.method === 'POST' && request.url === '/api/events') {
    try {
      const payload = JSON.parse(await readBody(request));
      const incomingEvents = Array.isArray(payload.events) ? payload.events : [];
      const normalizedEvents = incomingEvents.map(normalizeEvent).filter(Boolean);
      const existingEvents = readEvents();
      const existingIds = new Set(existingEvents.map((event) => event.id));
      const newEvents = normalizedEvents.filter((event) => !existingIds.has(event.id));

      writeEvents([...existingEvents, ...newEvents]);
      sendJson(response, 200, {
        accepted: newEvents.length,
        duplicates: normalizedEvents.length - newEvents.length,
      });
    } catch {
      sendJson(response, 400, { error: 'Invalid event payload' });
    }
    return;
  }

  sendJson(response, 404, { error: 'Not found' });
});

ensureDataFile();
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Robot Navigation API listening on http://localhost:${PORT}`);
});
