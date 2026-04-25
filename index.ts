import express, { Request, Response } from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import fetch from "node-fetch";
import { z } from "zod";

const PORT = process.env.PORT || 8080;
const API_URL = process.env.OW_API_URL!;
const API_KEY = process.env.OW_API_KEY!;

if (!API_URL || !API_KEY) {
  console.error("OW_API_URL and OW_API_KEY must be set.");
  process.exit(1);
}

// ── Open Wearables API helpers ────────────────────────────────────────────────

async function owGet(path: string, params?: Record<string, string>) {
  const url = new URL(`${API_URL}${path}`);
  if (params) {
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), {
    headers: { "X-Open-Wearables-API-Key": API_KEY },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OW API error ${res.status}: ${text}`);
  }
  return res.json();
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

// ── MCP Server factory ────────────────────────────────────────────────────────

function createServer(): McpServer {
  const server = new McpServer({
    name: "open-wearables",
    version: "1.0.0",
  });

  // List users accessible via this API key
  server.tool(
    "get_users",
    "List users accessible via the Open Wearables API key. Optionally filter by name or email.",
    {
      search: z.string().optional().describe("Filter by name or email (optional)"),
    },
    async ({ search }) => {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      const data = await owGet("/api/v1/users", params);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    }
  );

  // Activity summary (steps, calories, heart rate, intensity minutes)
  server.tool(
    "get_activity_summary",
    "Get daily activity data including steps, calories, heart rate, and intensity minutes for a user.",
    {
      user_id: z.string().describe("User UUID (get from get_users)"),
      start_date: z
        .string()
        .optional()
        .describe("Start date YYYY-MM-DD (default: 14 days ago)"),
      end_date: z
        .string()
        .optional()
        .describe("End date YYYY-MM-DD (default: today)"),
    },
    async ({ user_id, start_date, end_date }) => {
      const params: Record<string, string> = {
        start_date: start_date || daysAgo(14),
        end_date: end_date || today(),
      };
      const data = await owGet(`/api/v1/users/${user_id}/activity`, params);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    }
  );

  // Sleep summary
  server.tool(
    "get_sleep_summary",
    "Get sleep data including duration, stages, and efficiency for a user within a date range.",
    {
      user_id: z.string().describe("User UUID (get from get_users)"),
      start_date: z
        .string()
        .optional()
        .describe("Start date YYYY-MM-DD (default: 14 days ago)"),
      end_date: z
        .string()
        .optional()
        .describe("End date YYYY-MM-DD (default: today)"),
    },
    async ({ user_id, start_date, end_date }) => {
      const params: Record<string, string> = {
        start_date: start_date || daysAgo(14),
        end_date: end_date || today(),
      };
      const data = await owGet(`/api/v1/users/${user_id}/sleep`, params);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    }
  );

  // Workout events
  server.tool(
    "get_workout_events",
    "Get workout and exercise sessions for a user within a date range.",
    {
      user_id: z.string().describe("User UUID (get from get_users)"),
      start_date: z
        .string()
        .optional()
        .describe("Start date YYYY-MM-DD (default: 14 days ago)"),
      end_date: z
        .string()
        .optional()
        .describe("End date YYYY-MM-DD (default: today)"),
    },
    async ({ user_id, start_date, end_date }) => {
      const params: Record<string, string> = {
        start_date: start_date || daysAgo(14),
        end_date: end_date || today(),
      };
      const data = await owGet(`/api/v1/users/${user_id}/workouts`, params);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    }
  );

  // Recovery / readiness data
  server.tool(
    "get_recovery_data",
    "Get recovery or readiness scores including HRV, resting heart rate, and recovery score.",
    {
      user_id: z.string().describe("User UUID (get from get_users)"),
      start_date: z
        .string()
        .optional()
        .describe("Start date YYYY-MM-DD (default: 7 days ago)"),
      end_date: z
        .string()
        .optional()
        .describe("End date YYYY-MM-DD (default: today)"),
    },
    async ({ user_id, start_date, end_date }) => {
      const params: Record<string, string> = {
        start_date: start_date || daysAgo(7),
        end_date: end_date || today(),
      };
      const data = await owGet(`/api/v1/users/${user_id}/recovery`, params);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    }
  );

  // Health scores
  server.tool(
    "get_health_scores",
    "Get computed health scores (sleep score, resilience score, etc.) for a user.",
    {
      user_id: z.string().describe("User UUID (get from get_users)"),
      start_date: z
        .string()
        .optional()
        .describe("Start date YYYY-MM-DD (default: 7 days ago)"),
      end_date: z
        .string()
        .optional()
        .describe("End date YYYY-MM-DD (default: today)"),
    },
    async ({ user_id, start_date, end_date }) => {
      const params: Record<string, string> = {
        start_date: start_date || daysAgo(7),
        end_date: end_date || today(),
      };
      const data = await owGet(`/api/v1/users/${user_id}/scores`, params);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    }
  );

  return server;
}

// ── Express HTTP transport ────────────────────────────────────────────────────

const app = express();
app.use(express.json());

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "open-wearables-mcp" });
});

// MCP endpoint — one transport per session (stateless)
app.all("/mcp", async (req: Request, res: Response) => {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless
  });

  res.on("close", () => {
    transport.close();
    server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    console.error("MCP request error:", err);
    if (!res.headersSent) res.status(500).json({ error: "Internal error" });
  }
});

app.listen(PORT, () => {
  console.log(`Open Wearables MCP server running on http://0.0.0.0:${PORT}`);
  console.log(`  Backend: ${API_URL}`);
  console.log(`  MCP endpoint: http://0.0.0.0:${PORT}/mcp`);
});
