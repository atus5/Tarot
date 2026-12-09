import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { readingCheckpoint, readingPaths } from "@/features/reading/checkpoints";
import { isPrivateFileName } from "@/lib/private-files";

export function proxy(request: NextRequest) {
  let path: string;
  try {
    path = decodeURIComponent(request.nextUrl.pathname);
  } catch {
    return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  if (path.split("/").some(isPrivateFileName)) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const legacyEntry = "/trai-bai";
  if (path.startsWith(`${legacyEntry}/`)) {
    const legacyStep = readingCheckpoint(path.slice(legacyEntry.length));
    if (legacyStep && legacyStep !== "entry") {
      return NextResponse.redirect(new URL(readingPaths.entry, request.url), {
        status: 307,
        headers: { "Cache-Control": "private, no-store" },
      });
    }
  }

  const isReading = readingCheckpoint(path) !== undefined;
  if (!isReading && path !== legacyEntry && path !== "/quyen-rien-tu") return NextResponse.next();

  const nonce = randomBytes(18).toString("base64");
  const development = process.env.NODE_ENV === "development";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "script-src-attr 'none'",
    development ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    development ? "connect-src 'self' ws://localhost:* ws://127.0.0.1:*" : "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
