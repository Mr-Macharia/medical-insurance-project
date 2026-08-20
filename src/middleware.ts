import { NextResponse, type NextRequest } from "next/server";

/** Cookie holding the anonymous per-browser visitor id. */
export const VISITOR_COOKIE = "mi_visitor_id";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/**
 * Issues an anonymous visitor id so each browser gets its own thread history.
 *
 * The demo has no login, but `identifyUser` previously returned a hardcoded
 * "demo-user" for everybody, so every visitor shared one thread list (and one
 * set of Intelligence thread lookups). A cookie-backed UUID is enough to keep
 * visitors apart without standing up auth; swap this for a real auth-derived
 * identity when the demo gets one.
 */
export function middleware(request: NextRequest) {
  const response = NextResponse.next();

  if (!request.cookies.get(VISITOR_COOKIE)?.value) {
    response.cookies.set(VISITOR_COOKIE, crypto.randomUUID(), {
      httpOnly: true, // only the runtime reads it, server-side
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR_SECONDS,
    });
  }

  return response;
}

export const config = {
  // Page + runtime routes only. /gradio is proxied to the agent by the
  // next.config rewrite and must not be touched here.
  matcher: ["/((?!gradio|_next/static|_next/image|favicon.ico|charts|meta|reports).*)"],
};
