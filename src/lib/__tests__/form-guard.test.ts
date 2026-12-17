import { describe, expect, it } from "vitest";
import {
  clientIp,
  createRateLimiter,
  escapeHtml,
  escapeSlack,
  isSameOrigin,
  isValidEmail,
} from "../form-guard";

const MIN = 60_000;

describe("createRateLimiter", () => {
  it("上限までは通し、上限を超えた送信を止める", () => {
    const check = createRateLimiter({ limit: 3, windowMs: 10 * MIN });
    expect(check("ip-a", 0).ok).toBe(true);
    expect(check("ip-a", 1000).ok).toBe(true);
    expect(check("ip-a", 2000).ok).toBe(true);
    expect(check("ip-a", 3000).ok).toBe(false);
  });

  it("止めたときは、あと何秒で送れるかを返す", () => {
    const check = createRateLimiter({ limit: 1, windowMs: 10 * MIN });
    check("ip-a", 0);
    expect(check("ip-a", 4 * MIN)).toEqual({ ok: false, retryAfterSec: 360 });
  });

  it("時間枠を過ぎたらまた送れる", () => {
    const check = createRateLimiter({ limit: 1, windowMs: 10 * MIN });
    check("ip-a", 0);
    expect(check("ip-a", 10 * MIN - 1).ok).toBe(false);
    expect(check("ip-a", 10 * MIN).ok).toBe(true);
  });

  it("止められた送信は回数に数えない（連打しても解除が延びない）", () => {
    const check = createRateLimiter({ limit: 1, windowMs: 10 * MIN });
    check("ip-a", 0);
    check("ip-a", 9 * MIN); // 拒否
    expect(check("ip-a", 10 * MIN).ok).toBe(true);
  });

  it("送信元ごとに別々に数える", () => {
    const check = createRateLimiter({ limit: 1, windowMs: 10 * MIN });
    check("ip-a", 0);
    expect(check("ip-b", 1).ok).toBe(true);
  });

  it("覚える送信元の数に上限があり、古い順に忘れる", () => {
    const check = createRateLimiter({ limit: 1, windowMs: 10 * MIN, maxKeys: 2 });
    check("ip-a", 0);
    check("ip-b", 1);
    check("ip-c", 2); // ip-a を忘れる
    expect(check("ip-a", 3).ok).toBe(true);
    expect(check("ip-c", 4).ok).toBe(false);
  });
});

describe("clientIp", () => {
  it("x-forwarded-for の先頭を送信元とする", () => {
    const h = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(clientIp(h)).toBe("203.0.113.7");
  });

  it("x-forwarded-for が無ければ x-real-ip を使う", () => {
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
  });

  it("どちらも無ければ unknown にまとめる", () => {
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("isSameOrigin", () => {
  const from = (h: Record<string, string>) => isSameOrigin(new Headers(h));

  it("自サイトのページからの送信を通す", () => {
    expect(from({ host: "aoyamaeagles.com", origin: "https://aoyamaeagles.com" })).toBe(true);
  });

  it("他サイトからの送信を止める", () => {
    expect(from({ host: "aoyamaeagles.com", origin: "https://evil.example" })).toBe(false);
  });

  it("自サイト名を含むだけの別ドメインを止める", () => {
    expect(from({ host: "aoyamaeagles.com", origin: "https://aoyamaeagles.com.evil.example" })).toBe(false);
  });

  it("Origin が無いときは Referer で判定する", () => {
    expect(from({ host: "aoyamaeagles.com", referer: "https://aoyamaeagles.com/contact" })).toBe(true);
    expect(from({ host: "aoyamaeagles.com", referer: "https://evil.example/contact" })).toBe(false);
  });

  it("Origin も Referer も無い送信（スクリプトからの直接送信）を止める", () => {
    expect(from({ host: "aoyamaeagles.com" })).toBe(false);
  });

  it("壊れた Origin を止める", () => {
    expect(from({ host: "aoyamaeagles.com", origin: "null" })).toBe(false);
  });
});

describe("escapeHtml", () => {
  it("タグや属性として解釈される文字を無害化する", () => {
    expect(escapeHtml(`<img src=x onerror="a('b')">&`)).toBe(
      "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;"
    );
  });
});

describe("escapeSlack", () => {
  it("全員宛ての通知やリンクとして解釈される記号を無害化する", () => {
    expect(escapeSlack("<!channel> & <https://evil.example|click>")).toBe(
      "&lt;!channel&gt; &amp; &lt;https://evil.example|click&gt;"
    );
  });

  it("コードブロックを途中で閉じられないようにする", () => {
    expect(escapeSlack("a```b")).not.toContain("```");
  });
});

describe("isValidEmail", () => {
  it.each([
    ["taro@example.com", true],
    ["taro.yamada+nest@mail.example.co.jp", true],
    ["no-at-mark", false],
    ["a@b", false],
    ["a@example.com, b@example.com", false],
    ["a@example.com\nBcc: b@example.com", false],
    ["a b@example.com", false],
    [`${"a".repeat(250)}@example.com`, false],
  ])("%s → %s", (input, want) => {
    expect(isValidEmail(input)).toBe(want);
  });
});
