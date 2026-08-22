const SEVERITY_RANK = {
  Low: 1,
  Medium: 2,
  High: 3,
};

function roundCoordinate(value) {
  return Math.round(value * 1000) / 1000;
}

function aggregateRoadIssues(events) {
  const groups = new Map();

  for (const event of events) {
    if (!Number.isFinite(event.latitude) || !Number.isFinite(event.longitude)) {
      continue;
    }

    const key = `${roundCoordinate(event.latitude)}:${roundCoordinate(event.longitude)}`;
    const current = groups.get(key) || {
      key,
      latitudeTotal: 0,
      longitudeTotal: 0,
      magnitudeTotal: 0,
      reports: 0,
      severity: 'Low',
      firstSeen: event.timestamp,
      lastSeen: event.timestamp,
    };

    current.latitudeTotal += event.latitude;
    current.longitudeTotal += event.longitude;
    current.magnitudeTotal += event.magnitude;
    current.reports += 1;
    if (SEVERITY_RANK[event.severity] > SEVERITY_RANK[current.severity]) {
      current.severity = event.severity;
    }
    if (event.timestamp < current.firstSeen) current.firstSeen = event.timestamp;
    if (event.timestamp > current.lastSeen) current.lastSeen = event.timestamp;
    groups.set(key, current);
  }

  return [...groups.values()]
    .map((group) => ({
      key: group.key,
      latitude: group.latitudeTotal / group.reports,
      longitude: group.longitudeTotal / group.reports,
      reports: group.reports,
      severity: group.severity,
      averageMagnitude: group.magnitudeTotal / group.reports,
      confidence: Math.min(99, 35 + group.reports * 15),
      firstSeen: group.firstSeen,
      lastSeen: group.lastSeen,
    }))
    .sort((a, b) => b.confidence - a.confidence || b.reports - a.reports);
}

module.exports = { aggregateRoadIssues };
