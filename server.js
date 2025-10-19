import cors from "cors";
import express from "express";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Simple health endpoint
app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok", timestamp: Date.now() });
});

// In-memory data store
// issueId => { comments: Array<{ id: string, text: string, author?: string, createdAt: number }>, clients: Set<res> }
const issues = new Map();

function getOrCreateIssue(issueId) {
  if (!issues.has(issueId)) {
    issues.set(issueId, { comments: [], clients: new Set() });
  }
  return issues.get(issueId);
}

// SSE stream for an issue
app.get("/api/issues/:issueId/stream", (req, res) => {
  const { issueId } = req.params;
  const issue = getOrCreateIssue(issueId);

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  // Send a comment to confirm connection
  res.write(`event: hello\n`);
  res.write(`data: ${JSON.stringify({ message: "connected", issueId })}\n\n`);

  issue.clients.add(res);

  req.on("close", () => {
    issue.clients.delete(res);
    res.end();
  });
});

// Get comments for an issue
app.get("/api/issues/:issueId/comments", (req, res) => {
  const { issueId } = req.params;
  const issue = getOrCreateIssue(issueId);
  res.json({ comments: issue.comments });
});

// Post a new comment and broadcast
app.post("/api/issues/:issueId/comments", (req, res) => {
  const { issueId } = req.params;
  const { text, author } = req.body || {};

  if (!text || typeof text !== "string") {
    return res
      .status(400)
      .json({ error: 'Field "text" is required (string).' });
  }

  const issue = getOrCreateIssue(issueId);
  const comment = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    text,
    author: typeof author === "string" ? author : "anonymous",
    createdAt: Date.now(),
  };

  issue.comments.push(comment);

  // Broadcast via SSE
  const payload = JSON.stringify({ type: "comment_added", issueId, comment });
  for (const client of issue.clients) {
    try {
      client.write(`event: comment\n`);
      client.write(`data: ${payload}\n\n`);
    } catch (_) {
      // Remove broken clients on write error
      issue.clients.delete(client);
      try {
        client.end();
      } catch {}
    }
  }

  res.status(201).json({ ok: true, comment });
});

// Serve static client
app.use(express.static("public"));

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
