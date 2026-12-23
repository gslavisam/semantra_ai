import { createApiApp } from "../server/createApp.js";

const app = createApiApp();

// Ensure unmatched API/MCP routes return JSON 404 instead of plain-text/HTML
app.use((req, res) => {
  res.status(404).json({
    error: `API route not found: ${req.method} ${req.url}`,
  });
});

export default app;
