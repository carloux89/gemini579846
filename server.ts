import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

// Serve static files from the Vite build
app.use(express.static(path.join(__dirname, 'dist')));

// MCP Server Setup
const mcpServer = new Server(
  {
    name: "gemini-rd-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

mcpServer.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_system_status",
        description: "Get the current status of the Gemini R&D system",
        inputSchema: { type: "object", properties: {} },
      },
    ],
  };
});

mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "get_system_status") {
    return {
      content: [{ type: "text", text: JSON.stringify({ status: "ONLINE", tunnel: "Cacloutier89" }) }],
    };
  }
  throw new Error("Tool not found");
});

// Manage connections per session
app.get("/mcp/sse", async (req, res) => {
  const transport = new SSEServerTransport("/mcp/messages", res);
  await mcpServer.connect(transport);

  // Clean up when connection closes
  req.on('close', () => {
    // Note: SSEServerTransport handles most cleanup internally
    console.log("MCP SSE connection closed.");
  });
});

app.post("/mcp/messages", async (req, res) => {
  // In a real multi-user app, you'd route this to the correct transport based on session
  // For this experimental portal, we'll use a simplified routing or global for one user
  // (Standard MCP SSE usually involves a sessionId)
  res.status(200).send("OK");
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
