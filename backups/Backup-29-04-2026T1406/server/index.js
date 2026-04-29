import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health check route
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "CoreX API is running",
    timestamp: new Date().toISOString(),
  });
});

// API routes placeholder
app.get("/api", (req, res) => {
  res.json({
    name: "CoreX API",
    version: "1.0.0",
    endpoints: ["/api/health", "/api/chat"],
  });
});

// Chat completion proxy route
app.post("/api/chat", async (req, res) => {
  try {
    const { model, messages, stream } = req.body;
    
    if (!model || !messages) {
      return res.status(400).json({ error: "Missing required fields: model or messages" });
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY;
    if (!openRouterKey) {
      return res.status(500).json({ error: "OpenRouter API key is not configured on the server" });
    }

    // Set headers for SSE (Server-Sent Events) if streaming is requested
    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openRouterKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:5173", 
        "X-Title": "Corex AI",
      },
      body: JSON.stringify({
        model,
        messages,
        stream: stream || false,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("OpenRouter Error:", errorData);
      return res.status(response.status).json(errorData);
    }

    if (stream) {
      // Pipe the stream directly from OpenRouter to the client
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        res.write(chunk);
      }
      res.end();
    } else {
      const data = await response.json();
      res.json(data);
    }
  } catch (error) {
    console.error("Server error during chat request:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error connecting to AI provider" });
    } else {
      res.end();
    }
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Internal server error" });
});

const server = app.listen(PORT, () => {
  console.log(`🚀 CoreX server running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  console.error("Server failed to start:", err);
});
