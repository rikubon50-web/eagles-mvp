// src/app/api/contact/route.ts
import { NextResponse } from "next/server";
import {
  createSubmissionLimiter,
  escapeSlack,
  isSameOrigin,
  isValidEmail,
  textField,
} from "@/lib/form-guard";
import { saveContactMessage } from "@/lib/contact-messages";

const MIN = 60_000;
// 同じ送信元から10分に5回まで、サイト全体で1時間に40回まで
const limiter = createSubmissionLimiter({
  perIp: { limit: 5, windowMs: 10 * MIN },
  overall: { limit: 40, windowMs: 60 * MIN },
});

const invalid = () => NextResponse.json({ ok: false, error: "Invalid payload" }, { status: 400 });

async function notifySlack(text: string): Promise<void> {
  const res = await fetch(process.env.SLACK_WEBHOOK_URL!, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`Slack responded ${res.status}: ${await res.text()}`);
}

export async function POST(req: Request) {
  try {
    // 自サイトのフォーム以外（他サイト・スクリプトからの直接送信）は受け付けない
    if (!isSameOrigin(req.headers)) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const raw = await req.json().catch(() => null);
    if (!raw || typeof raw !== "object") return invalid();

    const name = textField(raw.name, 100);
    const phone = textField(raw.phone, 30);
    const email = textField(raw.email, 254);
    const message = textField(raw.message, 5000);
    if (!name || !email || !message || phone === null || !isValidEmail(email)) return invalid();

    // 回数制限は入力チェックの後（入力ミスを回数に数えない）
    const rate = limiter(req.headers);
    if (!rate.ok) {
      return NextResponse.json(
        { ok: false, error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const text = [
      "📩 *お問い合わせが届きました*",
      `*お名前*: ${escapeSlack(name)}`,
      phone ? `*電話*: ${escapeSlack(phone)}` : "",
      `*メール*: ${escapeSlack(email)}`,
      `*内容*:`,
      "```",
      escapeSlack(message),
      "```",
      `受信: ${new Date().toLocaleString("ja-JP")}`,
    ].filter(Boolean).join("\n");

    // データベースへの保存（管理画面 /admin/contact で見る）と Slack 通知を両方行う。
    // 片方が落ちていても、もう片方に届いていれば問い合わせは失われないので受付成功とする。
    const [saved, notified] = await Promise.allSettled([
      saveContactMessage({ name, email, phone, message }),
      notifySlack(text),
    ]);
    if (saved.status === "rejected") console.error("CONTACT_SAVE_ERROR", saved.reason);
    if (notified.status === "rejected") console.error("SLACK_ERROR", notified.reason);
    if (saved.status === "rejected" && notified.status === "rejected") {
      return NextResponse.json({ ok: false }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
