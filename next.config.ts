import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: true },
  serverExternalPackages: ["pino", "thread-stream"],
  // Same-origin proxy for the Gradio slice explorer in the single-container
  // deploy: the agent serves /gradio on the internal port, browsers can only
  // reach the public Next port. Harmless in dev (dashboard iframe defaults to
  // http://localhost:8000/gradio unless NEXT_PUBLIC_EXPLORER_URL=/gradio).
  async rewrites() {
    return [
      {
        source: "/gradio/:path*",
        destination: "http://127.0.0.1:8000/gradio/:path*",
      },
    ];
  },
  env: {
    // The public Threads UI flag is DERIVED from the server-side license token.
    // Set COPILOTKIT_LICENSE_TOKEN (only) to enable Threads — do not set this flag
    // directly. NOTE: NEXT_PUBLIC_* resolves at BUILD time while the runtime reads
    // the token per-request, so the UI gate and runtime agree only when the token is
    // present at build time (the standard `next dev` / host-build flow). For a
    // standalone/Docker image built without the token and injected at runtime, set
    // COPILOTKIT_LICENSE_TOKEN at build time too (or gate the UI at runtime) so the
    // baked flag reflects it.
    NEXT_PUBLIC_COPILOTKIT_THREADS_ENABLED: process.env.COPILOTKIT_LICENSE_TOKEN
      ? "true"
      : "false",
  },
};

export default nextConfig;
