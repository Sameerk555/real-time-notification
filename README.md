Real-time Notifications (SSE) — React + Node

Run locally

1. Install dependencies
   npm install

2. Start server
   npm start

3. Open the client
   http://localhost:3000

What’s included

- /health — Simple health endpoint
- SSE stream — /api/issues/:issueId/stream
- Comments API — GET/POST /api/issues/:issueId/comments
- Static client — served from public/

Client reconnect strategy

- Wrapper re-creates EventSource on errors with exponential backoff and jitter
- Resets backoff on successful open; probes /health before reconnecting

Notes

- Data is in-memory; restarting the server clears comments
- For production, back with a real database and auth
