// 公開フォーム（お問い合わせ・入会）の送信口を守るための共通部品。
// 外部サービスを使わない簡易対策なので、サーバーの各インスタンス内でだけ数える（厳密な制限ではない）。

type RateResult = { ok: true } | { ok: false; retryAfterSec: number };

/**
 * 送信元(key)ごとに「windowMs の間に limit 回まで」を数える。
 * 拒否した送信は回数に数えない。覚える送信元は maxKeys 件までで、古い順に忘れる。
 */
export function createRateLimiter(opts: { limit: number; windowMs: number; maxKeys?: number }) {
  const { limit, windowMs, maxKeys = 2000 } = opts;
  const hits = new Map<string, number[]>();

  return function check(key: string, now: number = Date.now()): RateResult {
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);

    if (recent.length >= limit) {
      hits.set(key, recent);
      return { ok: false, retryAfterSec: Math.ceil((recent[0] + windowMs - now) / 1000) };
    }

    recent.push(now);
    hits.delete(key); // 入れ直して「最近使った順」を保つ
    hits.set(key, recent);
    while (hits.size > maxKeys) {
      const oldest = hits.keys().next().value as string;
      hits.delete(oldest);
    }
    return { ok: true };
  };
}

/** 送信元IP。Vercel は x-forwarded-for を上書きするので先頭を信用できる。 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * 自サイトのページから送られたリクエストか。ブラウザは POST に必ず Origin を付けるので、
 * 無いもの（スクリプトからの直接送信）と他サイト発のものを止める。
 */
export function isSameOrigin(headers: Headers): boolean {
  const host = headers.get("host")?.toLowerCase();
  if (!host) return false;
  const sender = hostOf(headers.get("origin")) ?? hostOf(headers.get("referer"));
  return sender === host;
}

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** メール本文(HTML)に入力値を埋め込む前に通す。 */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

/** Slack通知に入力値を埋め込む前に通す（<!channel> やリンク、コードブロック閉じを無効化）。 */
export function escapeSlack(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/```/g, "'''");
}

/** 宛先として使えるメールアドレスか（1件のみ・空白や改行なし・254文字以内）。 */
export function isValidEmail(s: string): boolean {
  return s.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(s);
}

/**
 * フォームの入力値を取り出す。未入力は ""、文字列でない値や max 文字超えは null（＝不正）。
 */
export function textField(raw: unknown, max: number): string | null {
  if (raw === undefined || raw === null) return "";
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  return value.length <= max ? value : null;
}

type Window = { limit: number; windowMs: number };

/**
 * 「同じ送信元から」と「サイト全体で」の2段で送信回数を制限する。
 * 全体の上限は、送信元を変えながらの大量送信で通知先やメール送信枠が埋まるのを防ぐ。
 */
export function createSubmissionLimiter(opts: { perIp: Window; overall: Window }) {
  const perIp = createRateLimiter(opts.perIp);
  const overall = createRateLimiter({ ...opts.overall, maxKeys: 1 });
  return function check(headers: Headers, now: number = Date.now()): RateResult {
    const mine = perIp(clientIp(headers), now);
    return mine.ok ? overall("all", now) : mine;
  };
}
