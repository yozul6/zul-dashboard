// Thin fetch wrapper. All endpoints are same-origin relative URLs — the
// backend (once wired) serves this SPA. There is intentionally no mock
// fallback: if the backend is down, `api()` returns null and the UI
// renders honest empty / unreachable states. This is not a demo.

import { markOk, markFail } from "./connectivity";

export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T | null> {
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch(path, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const ct = res.headers.get("content-type") ?? "";
    markOk();
    if (ct.includes("application/json")) return (await res.json()) as T;
    return (await res.text()) as unknown as T;
  } catch {
    markFail();
    return null;
  }
}

export function wsUrl(path = "/ws"): string {
  if (typeof window === "undefined") return "";
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  return `${proto}://${window.location.host}${path}`;
}
