import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { appOrigin } from "@/lib/env";

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function privateJson(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" },
  });
}

export function originIsAllowed(request: NextRequest) {
  const expected = appOrigin();
  return Boolean(expected && request.headers.get("origin") === expected);
}

export function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function digestMatches(a: string, b: string) {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

export function clientIpDigest(request: NextRequest) {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret) return null;
  const value = request.headers.get("x-real-ip")?.trim() || "unknown";
  return createHmac("sha256", secret).update(value).digest("hex");
}

export async function readBoundedBytes(request: Request, maxBytes: number) {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return null;
  if (!request.body) return new Uint8Array();

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return output;
}

export async function readBoundedJson(request: Request, maxBytes = 16 * 1024) {
  const bytes = await readBoundedBytes(request, maxBytes);
  if (!bytes) return { ok: false as const, value: null };
  try {
    return { ok: true as const, value: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown };
  } catch {
    return { ok: false as const, value: null };
  }
}
