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

/**
 * 外部サービス(Slack / Resend / Supabase)への送信を横取りして記録する。
 * failing に一致するURLへの送信は、相手側の障害(HTTP 500)として返す。
 */
export function captureOutbound(opts: { failing?: (url: string) => boolean } = {}): SentRequest[] {
  const sent: SentRequest[] = [];
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    sent.push({ url, body: JSON.parse(String(init?.body ?? "null")) });
    if (opts.failing?.(url)) {
      return new Response(JSON.stringify({ message: "upstream down" }), {
        status: 500,
        headers: { "content-type": "application/json" },
      });
    }
    // Supabase の RPC(戻り値なし) は 204、それ以外は 200
    return url.includes("/rest/v1/") ? new Response(null, { status: 204 }) : new Response("ok", { status: 200 });
  });
  return sent;
}
