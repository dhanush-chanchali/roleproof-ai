"use client";
/** fetch wrapper for our own API: JSON in/out, refreshes the session once on 401, never throws on HTTP errors. */
export type ApiResult<T> = { ok: true; data: T; status: number } | { ok: false; error: string; status: number; data?: Record<string, unknown> };

let refreshing: Promise<boolean> | null = null;
export function refreshSession(): Promise<boolean> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => setTimeout(() => (refreshing = null), 0));
  return refreshing;
}

export async function api<T>(url: string, init: Omit<RequestInit, "body"> & { json?: unknown; body?: BodyInit } = {}): Promise<ApiResult<T>> {
  const { json, ...rest } = init;
  const opts: RequestInit = { ...rest, headers: { ...(json !== undefined ? { "content-type": "application/json" } : {}), ...(rest.headers ?? {}) }, body: json !== undefined ? JSON.stringify(json) : rest.body };
  const go = () => fetch(url, opts);
  try {
    let r = await go();
    if (r.status === 401 && !url.startsWith("/api/auth/")) {
      if (await refreshSession()) r = await go();
    }
    const body = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    if (!r.ok || body.ok === false) return { ok: false, error: typeof body.error === "string" ? body.error : `Request failed (${r.status}).`, status: r.status, data: body };
    return { ok: true, data: body as T, status: r.status };
  } catch {
    return { ok: false, error: "Network error — check your connection and try again.", status: 0 };
  }
}
