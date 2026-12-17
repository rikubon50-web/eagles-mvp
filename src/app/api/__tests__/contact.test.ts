import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { captureOutbound, formRequest, type SentRequest } from "./helpers";

const SLACK = "https://hooks.slack.test/contact";
const SAVE = "https://db.test/rest/v1/rpc/submit_contact_message";
const valid = { name: "山田 太郎", phone: "090-0000-0000", email: "taro@example.com", message: "練習見学したいです" };

let POST: (req: Request) => Promise<Response>;
let sent: SentRequest[];
const slacks = () => sent.filter((s) => s.url === SLACK);
const saves = () => sent.filter((s) => s.url === SAVE);

/** 外部サービスの状態を決めて、送信口を読み込み直す */
async function setup(opts: Parameters<typeof captureOutbound>[0] = {}) {
  vi.resetModules(); // 回数カウンタをテストごとに作り直す
  vi.stubEnv("SLACK_WEBHOOK_URL", SLACK);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-test-key");
  sent = captureOutbound(opts);
  ({ POST } = await import("../contact/route"));
}

beforeEach(() => setup());

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const post = (body: unknown, opts?: Parameters<typeof formRequest>[2]) =>
  POST(formRequest("/api/contact", body, opts));

describe("POST /api/contact", () => {
  it("正しい送信はSlackに1回通知する", async () => {
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(slacks()).toHaveLength(1);
    expect(slacks()[0].body.text).toContain("山田 太郎");
    expect(slacks()[0].body.text).toContain("練習見学したいです");
  });

  it("正しい送信は、入力内容をそのままデータベースに1件保存する", async () => {
    await post({ ...valid, message: "  <b>質問</b>です  " });
    expect(saves()).toHaveLength(1);
    expect(saves()[0].body).toEqual({
      p_name: "山田 太郎",
      p_email: "taro@example.com",
      p_phone: "090-0000-0000",
      p_message: "<b>質問</b>です", // 保存は加工しない（表示側でエスケープする）
    });
  });

  it("Slackが落ちていても、保存できていれば受付成功にする", async () => {
    await setup({ failing: (url) => url === SLACK });
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(saves()).toHaveLength(1);
  });

  it("データベースが落ちていても、Slackに届けば受付成功にする", async () => {
    await setup({ failing: (url) => url === SAVE });
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(slacks()).toHaveLength(1);
  });

  it("保存も通知もできなかったときは502で失敗を伝える", async () => {
    await setup({ failing: () => true });
    const res = await post(valid);
    expect(res.status).toBe(502);
  });

  it("本文に書かれた全員宛て通知の記号を無効化して通知する", async () => {
    await post({ ...valid, message: "<!channel> 緊急" });
    expect(slacks()[0].body.text).toContain("&lt;!channel&gt; 緊急");
    expect(slacks()[0].body.text).not.toContain("<!channel>");
  });

  it("他サイトからの送信は403で止め、通知しない", async () => {
    const res = await post(valid, { headers: { origin: "https://evil.example" } });
    expect(res.status).toBe(403);
    expect(sent).toHaveLength(0);
  });

  it("スクリプトからの直接送信(Originなし)は403で止める", async () => {
    const res = await post(valid, { headers: { origin: null } });
    expect(res.status).toBe(403);
    expect(sent).toHaveLength(0);
  });

  it("メールアドレスの形式が不正なら400で、通知しない", async () => {
    const res = await post({ ...valid, email: "not-an-email" });
    expect(res.status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it("長すぎる本文は400で、通知しない", async () => {
    const res = await post({ ...valid, message: "あ".repeat(5001) });
    expect(res.status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it("文字列でない値や壊れたJSONは500ではなく400で返す", async () => {
    expect((await post({ ...valid, name: { a: 1 } })).status).toBe(400);
    expect((await post("{broken")).status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it("同じ送信元からの6回目を429で止め、通知は5回までにする", async () => {
    const ip = "198.51.100.20";
    for (let i = 0; i < 5; i++) expect((await post(valid, { ip })).status).toBe(200);
    const res = await post(valid, { ip });
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(slacks()).toHaveLength(5);
    expect(saves()).toHaveLength(5);
  });

  it("別の送信元は、他人の連打に巻き込まれない", async () => {
    for (let i = 0; i < 6; i++) await post(valid, { ip: "198.51.100.21" });
    expect((await post(valid, { ip: "198.51.100.22" })).status).toBe(200);
  });

  it("入力ミスで弾かれた送信は回数に数えない", async () => {
    const ip = "198.51.100.23";
    for (let i = 0; i < 10; i++) await post({ ...valid, email: "x" }, { ip });
    expect((await post(valid, { ip })).status).toBe(200);
  });

  it("送信元を変えながらの大量送信も、全体の上限で止める", async () => {
    let lastStatus = 0;
    for (let i = 0; i < 41; i++) lastStatus = (await post(valid, { ip: `10.1.0.${i}` })).status;
    expect(lastStatus).toBe(429);
    expect(slacks()).toHaveLength(40);
    expect(saves()).toHaveLength(40);
  });
});
