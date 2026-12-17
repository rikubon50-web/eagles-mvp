import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { captureOutbound, formRequest, type SentRequest } from "./helpers";

const SLACK = "https://hooks.slack.test/membership";
const RESEND = "https://api.resend.com/emails";
const valid = {
  name: "山田 花子",
  email: "hanako@example.com",
  phone: "090-0000-0000",
  address: "東京都渋谷区",
  membershipType: "個人会員",
  supportMessage: "応援しています",
};

let POST: (req: Request) => Promise<Response>;
let sent: SentRequest[];

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("SLACK_WEBHOOK_URL", SLACK);
  vi.stubEnv("RESEND_API_KEY", "test-key");
  vi.stubEnv("MEMBERSHIP_OPEN", "true");
  sent = captureOutbound();
  ({ POST } = await import("../membership/route"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const post = (body: unknown, opts?: Parameters<typeof formRequest>[2]) =>
  POST(formRequest("/api/membership", body, opts));
const mails = () => sent.filter((s) => s.url === RESEND);
const slacks = () => sent.filter((s) => s.url === SLACK);

describe("POST /api/membership（受付停止中）", () => {
  it("受付を開けていない間は503で断り、メールも通知も送らない", async () => {
    vi.stubEnv("MEMBERSHIP_OPEN", "");
    const res = await post(valid);
    expect(res.status).toBe(503);
    expect(sent).toHaveLength(0);
  });
});

describe("POST /api/membership（受付中）", () => {
  it("正しい申込は、本人宛てメール1通とSlack通知1回を送る", async () => {
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(mails()).toHaveLength(1);
    expect(mails()[0].body.to).toBe("hanako@example.com");
    expect(mails()[0].body.html).toContain("山田 花子 様");
    expect(slacks()).toHaveLength(1);
    expect(slacks()[0].body.text).toContain("個人会員");
  });

  it("入力値に含まれるHTMLを、メール本文でタグとして働かせない", async () => {
    await post({ ...valid, name: `<a href="https://evil.example">当選</a>`, supportMessage: "<img src=x>" });
    const html: string = mails()[0].body.html;
    expect(html).toContain("&lt;a href=&quot;https://evil.example&quot;&gt;当選&lt;/a&gt;");
    expect(html).not.toContain("<img src=x>");
  });

  it("宛先を複数にしようとするメールアドレスは400で、何も送らない", async () => {
    const res = await post({ ...valid, email: "a@example.com, b@example.com" });
    expect(res.status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it("他サイトからの送信は403で止め、何も送らない", async () => {
    const res = await post(valid, { headers: { origin: "https://evil.example" } });
    expect(res.status).toBe(403);
    expect(sent).toHaveLength(0);
  });

  it("長すぎる入力は400で、何も送らない", async () => {
    const res = await post({ ...valid, address: "あ".repeat(301) });
    expect(res.status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it("同じ送信元からの4回目を429で止め、メールは3通までにする", async () => {
    const ip = "198.51.100.30";
    for (let i = 0; i < 3; i++) expect((await post(valid, { ip })).status).toBe(200);
    const res = await post(valid, { ip });
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(mails()).toHaveLength(3);
  });

  it("送信元を変えながらの大量送信も、全体の上限で止める", async () => {
    let lastStatus = 0;
    for (let i = 0; i < 21; i++) lastStatus = (await post(valid, { ip: `10.2.0.${i}` })).status;
    expect(lastStatus).toBe(429);
    expect(mails()).toHaveLength(20);
  });
});
