import { vi } from "vitest";

export const SITE = "aoyamaeagles.com";

/** 自サイトのフォームから送られた形のリクエストを作る。headers で上書き・削除できる。 */
export function formRequest(
  path: string,
  body: unknown,
  opts: { ip?: string; headers?: Record<string, string | null> } = {}
): Request {
  const headers = new Headers({
    "content-type": "application/json",
    host: SITE,
    origin: `https://${SITE}`,
    "x-forwarded-for": opts.ip ?? "203.0.113.1",
  });
  for (const [k, v] of Object.entries(opts.headers ?? {})) {
    if (v === null) headers.delete(k);
    else headers.set(k, v);
  }
  return new Request(`https://${SITE}${path}`, {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

export type SentRequest = { url: string; body: any };

/** 外部サービス(Slack / Resend)への送信を横取りして記録する。 */
export function captureOutbound(): SentRequest[] {
  const sent: SentRequest[] = [];
  vi.stubGlobal("fetch", async (url: string | URL, init?: RequestInit) => {
    sent.push({ url: String(url), body: JSON.parse(String(init?.body ?? "null")) });
    return new Response("ok", { status: 200 });
  });
  return sent;
}
