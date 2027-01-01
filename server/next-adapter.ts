import type { HttpRequestLike, HttpResponseLike } from "./http.ts";
import { MAX_MULTIPART_BODY_BYTES } from "./validation/pdf.ts";

export type LegacyHandler = (req: HttpRequestLike, res: HttpResponseLike) => Promise<void>;

/**
 * Adapts a Web Fetch `Request` (Next.js App Router Route Handler) to the existing
 * ONLINE `HttpRequestLike` / `HttpResponseLike` handler contract without rewriting
 * any validation, rate limiting, security, or Notion logic.
 */
export async function adaptHandler(
  request: Request,
  handler: LegacyHandler,
  routeParams: Record<string, string> = {},
): Promise<Response> {
  const url = new URL(request.url);
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });

  const query: Record<string, string | string[]> = {};
  url.searchParams.forEach((value, key) => {
    const existing = query[key];
    if (existing === undefined) {
      query[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      query[key] = [existing, value];
    }
  });
  for (const [key, value] of Object.entries(routeParams)) {
    query[key] = value;
  }

  let body: Uint8Array | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_MULTIPART_BODY_BYTES) {
      return new Response(
        JSON.stringify({
          error: {
            code: "INVALID_PAYLOAD",
            message: "Request payload exceeds the maximum allowed size.",
          },
        }),
        {
          status: 413,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "strict-origin-when-cross-origin",
          },
        },
      );
    }
    const buf = new Uint8Array(await request.arrayBuffer());
    if (buf.byteLength > MAX_MULTIPART_BODY_BYTES) {
      return new Response(
        JSON.stringify({
          error: {
            code: "INVALID_PAYLOAD",
            message: "Request payload exceeds the maximum allowed size.",
          },
        }),
        {
          status: 413,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "strict-origin-when-cross-origin",
          },
        },
      );
    }
    body = buf;
  }

  const req: HttpRequestLike = {
    method: request.method,
    url: `${url.pathname}${url.search}`,
    headers,
    query,
    body,
  };

  const responseHeaders = new Headers();
  let statusCode = 200;
  let responseBody = "";

  const res: HttpResponseLike = {
    get statusCode() {
      return statusCode;
    },
    set statusCode(code: number) {
      statusCode = code;
    },
    setHeader(name: string, value: string) {
      responseHeaders.set(name, value);
    },
    end(chunk = "") {
      responseBody = chunk;
    },
  };

  await handler(req, res);

  const nullBodyStatus = statusCode === 204 || statusCode === 304 || statusCode === 302;
  return new Response(nullBodyStatus ? null : responseBody, {
    status: statusCode,
    headers: responseHeaders,
  });
}
