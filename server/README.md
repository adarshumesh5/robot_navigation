# Development API

This is a small local-only API for testing event synchronization. It is not ready for production or public internet exposure.

## Run

From the project root:

```bash
npm run server
```

The API listens on port `8787`.

- `GET /health` checks that the server is running.
- `GET /api/events` lists stored events.
- `POST /api/events` accepts a batch of events.
- `GET /api/road-issues` groups nearby events and returns confidence scores.

When testing on a physical phone, set `EXPO_PUBLIC_API_URL` to the computer's local network address, for example:

```text
EXPO_PUBLIC_API_URL=http://192.168.1.20:8787
```

The file `server/data/events.json` is only a development data store. Authentication, a real database, rate limiting, and privacy controls are required before deployment. For a standalone build, use HTTPS for the API; this local HTTP server is intended for development testing only.
