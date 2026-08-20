import {
  CopilotRuntime,
  CopilotKitIntelligence,
  createCopilotEndpoint,
  InMemoryAgentRunner,
} from "@copilotkit/runtime/v2";
import { createDefaultAgent } from "@/agent";
import { handle } from "hono/vercel";
import { VISITOR_COOKIE } from "@/middleware";

/** Reads the anonymous visitor id that middleware.ts issued for this browser. */
function visitorIdFrom(request: Request): string {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${VISITOR_COOKIE}=([^;]+)`));
  // Fall back to a throwaway id rather than collapsing everyone onto one
  // shared identity if the cookie is somehow missing.
  return match ? decodeURIComponent(match[1]) : `anon-${crypto.randomUUID()}`;
}

const runtime = new CopilotRuntime({
  agents: {
    default: createDefaultAgent(),
  },
  // --- copilotkit:intelligence (remove this block to opt out) ---
  ...(process.env.COPILOTKIT_LICENSE_TOKEN
    ? {
      intelligence: new CopilotKitIntelligence({
        apiKey: process.env.INTELLIGENCE_API_KEY ?? "",
        apiUrl: process.env.INTELLIGENCE_API_URL ?? "http://localhost:4201",
        wsUrl:
          process.env.INTELLIGENCE_GATEWAY_WS_URL ?? "ws://localhost:4401",
      }),
      // Anonymous per-browser identity (see middleware.ts). Each visitor gets
      // their own thread history without requiring a login; replace with a real
      // auth-derived identity when the app grows one.
      identifyUser: (request: Request) => {
        const id = visitorIdFrom(request);
        return { id, name: `Visitor ${id.slice(0, 8)}` };
      },
      licenseToken: process.env.COPILOTKIT_LICENSE_TOKEN,
    }
    : { runner: new InMemoryAgentRunner() }),
  // --- /copilotkit:intelligence ---
});

const app = createCopilotEndpoint({
  runtime,
  basePath: "/api/copilotkit",
});

export const GET = handle(app);
export const POST = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);
