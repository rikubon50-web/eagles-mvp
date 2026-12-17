// Membership application endpoint (Slack notify + Auto-reply email)
import { NextResponse } from "next/server";
import {
  createSubmissionLimiter,
  escapeHtml,
  escapeSlack,
  isSameOrigin,
  isValidEmail,
  textField,
} from "@/lib/form-guard";

const MIN = 60_000;
// 申込者のアドレス宛てにメールを自動送信するので、お問い合わせより厳しくする。
// 同じ送信元から10分に3回まで、サイト全体で1時間に20回まで
const limiter = createSubmissionLimiter({
  perIp: { limit: 3, windowMs: 10 * MIN },
  overall: { limit: 20, windowMs: 60 * MIN },
});

async function postToSlack(payload: {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  memberType: string;
  message?: string;
}) {
  const webhook = process.env.SLACK_WEBHOOK_URL;
  if (!webhook) return; // optional

  const lines = [
    "🪶 *NEST 入会申込が届きました*",
    `*お名前*: ${escapeSlack(payload.name)}`,
    `*メール*: ${escapeSlack(payload.email)}`,
    payload.phone ? `*電話*: ${escapeSlack(payload.phone)}` : "",
    payload.address ? `*住所*: ${escapeSlack(payload.address)}` : "",
    `*会員種別*: ${escapeSlack(payload.memberType)}`,
    payload.message ? "*応援メッセージ*:\n```" + escapeSlack(payload.message) + "```" : "",
    `受信: ${new Date().toLocaleString("ja-JP")}`,
  ].filter(Boolean);

  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: lines.join("\n") }),
    });
  } catch (e) {
    console.error("SLACK_ERROR", e);
  }
}

async function sendEmail(to: string, subject: string, html: string, text?: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM || "no-reply@example.com";
  if (!apiKey) {
    console.warn("RESEND_API_KEY is not set. Skip email sending.");
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html, text }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("RESEND_ERROR", res.status, body);
    }
  } catch (e) {
    console.error("RESEND_EXCEPTION", e);
  }
}

export async function POST(req: Request) {
  try {
    // 受付停止中（2026-12〜）。ファンクラブ制度の再設計が終わるまで、振込先入りの自動返信を送らない。
    // 再開するときは Vercel の環境変数 MEMBERSHIP_OPEN=true を設定し、
    // src/app/membership/_archive/page.tsx のフォームを page.tsx に戻す。
    if (process.env.MEMBERSHIP_OPEN !== "true") {
      return NextResponse.json({ ok: false, error: "Closed" }, { status: 503 });
    }

    // 自サイトのフォーム以外（他サイト・スクリプトからの直接送信）は受け付けない
    if (!isSameOrigin(req.headers)) {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }

    const raw = await req.json().catch(() => null);
    const invalid = (missing: string[] = []) =>
      NextResponse.json({ ok: false, error: "Invalid payload", missing }, { status: 400 });
    if (!raw || typeof raw !== "object") return invalid();

    // フロントのキー揺れを吸収
    const name = textField(raw.name, 100);
    const email = textField(raw.email, 254);
    const phone = textField(raw.phone ?? raw.tel, 30);
    const address = textField(raw.address, 300); // 任意
    const memberType = textField(raw.memberType ?? raw.membershipType, 50);
    const message = textField(raw.message ?? raw.supportMessage, 2000);
    if (
      name === null || email === null || phone === null ||
      address === null || memberType === null || message === null
    ) {
      return invalid();
    }

    // 必須: name / email / memberType
    const missing: string[] = [];
    if (!name) missing.push("name");
    if (!email || !isValidEmail(email)) missing.push("email");
    if (!memberType) missing.push("memberType");
    if (missing.length) return invalid(missing);

    // 回数制限は入力チェックの後（入力ミスを回数に数えない）
    const rate = limiter(req.headers);
    if (!rate.ok) {
      return NextResponse.json(
        { ok: false, error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    // Slack 送信（失敗してもレスポンスは継続。完了は下でまとめて待つ）
    const slackDone = postToSlack({ name, email, phone, address, memberType, message });

    // メール本文(HTML)に埋め込む入力値は必ずエスケープする
    const h = {
      name: escapeHtml(name),
      email: escapeHtml(email),
      phone: escapeHtml(phone),
      address: escapeHtml(address),
      memberType: escapeHtml(memberType),
      message: escapeHtml(message),
    };

    // 口座情報（.env から）
    const BANK_NAME = process.env.BANK_NAME ?? "";
    const BANK_BRANCH = process.env.BANK_BRANCH ?? "";
    const BANK_ACCOUNT_TYPE = process.env.BANK_ACCOUNT_TYPE ?? "";
    const BANK_ACCOUNT_NUMBER = process.env.BANK_ACCOUNT_NUMBER ?? "";
    const BANK_ACCOUNT_NAME = process.env.BANK_ACCOUNT_NAME ?? "";

    const subject = "【EAGLES NEST】入会申請を受け付けました（お振込のご案内）";

    const bankBlock = `
      <table style="width:100%;max-width:560px;border:1px solid #e5e7eb;border-collapse:collapse">
        <tbody>
          <tr>
            <th style="text-align:left;padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb;width:40%">銀行名</th>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb">${BANK_NAME}</td>
          </tr>
          <tr>
            <th style="text-align:left;padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb">支店</th>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb">${BANK_BRANCH}</td>
          </tr>
          <tr>
            <th style="text-align:left;padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb">種別</th>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb">${BANK_ACCOUNT_TYPE}</td>
          </tr>
          <tr>
            <th style="text-align:left;padding:10px 12px;background:#f8fafc;border-bottom:1px solid #e5e7eb">口座番号</th>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb">${BANK_ACCOUNT_NUMBER}</td>
          </tr>
          <tr>
            <th style="text-align:left;padding:10px 12px;background:#f8fafc;">口座名義</th>
            <td style="padding:10px 12px;">${BANK_ACCOUNT_NAME}</td>
          </tr>
        </tbody>
      </table>
    `;

    const html = `
      <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;line-height:1.7;color:#0f172a">
        <p>${h.name} 様</p>
        <p>EAGLES NEST への入会申請を受け付けました。<br/>下記口座へ年会費のご入金をお願いいたします。</p>
        ${bankBlock}
        <p style="margin-top:16px">入金の確認ができ次第、会員登録の完了メールをお送りします。</p>
        <p style="margin-top:16px">なお下記のご登録内容に誤りがある場合はHPからお問い合わせ下さい。</p>
        <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/>
        <p style="font-size:14px;color:#475569;margin:0">ご登録内容</p>
        <ul style="font-size:14px;color:#334155;margin:8px 0 0 0;padding:0 0 0 16px">
          <li>お名前：${h.name}</li>
          <li>メール：${h.email}</li>
          <li>電話番号：${h.phone || "-"}</li>
          <li>住所：${h.address || "-"}</li>
          <li>会員種別：${h.memberType}</li>
        </ul>
        ${message ? `<p style="font-size:14px;color:#334155">メッセージ：${h.message}</p>` : ""}
        <p style="margin-top:24px;font-size:12px;color:#64748b">本メールにお心当たりがない場合は破棄してください。</p>
      </div>
    `;

    const text = [
      `${name} 様`,
      "",
      "EAGLES NEST への入会申請を受け付けました。下記口座へ年会費のご入金をお願いいたします。",
      "",
      `銀行名：${BANK_NAME}`,
      `支店：${BANK_BRANCH}`,
      `種別：${BANK_ACCOUNT_TYPE}`,
      `口座番号：${BANK_ACCOUNT_NUMBER}`,
      `口座名義：${BANK_ACCOUNT_NAME}`,
      "",
      "— ご登録内容 —",
      `お名前：${name}`,
      `メール：${email}`,
      `電話番号：${phone || "-"}`,
      `住所：${address || "-"}`,
      `会員種別：${memberType}`,
      message ? `メッセージ：${message}` : "",
    ].join("\n");

    // 応答を返すと処理が打ち切られることがあるので、送信完了を待ってから返す
    // （どちらも内部で失敗を握っているので、片方が失敗しても申込自体は成功扱い）
    await Promise.all([slackDone, sendEmail(email, subject, html, text)]);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Membership POST error:", e);
    return NextResponse.json({ ok: false, error: "Unexpected error" }, { status: 500 });
  }
}