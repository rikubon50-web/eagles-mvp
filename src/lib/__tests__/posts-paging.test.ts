import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Next のキャッシュ層は実行環境が無いと動かないので素通しにする（テスト対象はページ計算と取得）
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

const TOTAL = 50; // 24件/ページ → 3ページ（最終ページは2件）

/** PostgREST の一覧取得を再現する。範囲外の offset には本物と同じ 416 (PGRST103) を返す。 */
function fakePostgrest() {
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === "string" || input instanceof URL ? String(input) : input.url);
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number(url.searchParams.get("limit") ?? TOTAL);
    const headers = { "content-type": "application/json" };

    if (method === "HEAD") {
      return new Response(null, { status: 200, headers: { ...headers, "content-range": `*/${TOTAL}` } });
    }
    if (offset >= TOTAL) {
      return new Response(
        JSON.stringify({ code: "PGRST103", message: "Requested range not satisfiable", details: null, hint: null }),
        { status: 416, headers: { ...headers, "content-range": `*/${TOTAL}` } }
      );
    }
    const end = Math.min(offset + limit, TOTAL);
    const rows = Array.from({ length: end - offset }, (_, i) => ({
      id: `post-${offset + i + 1}`,
      title: `記事${offset + i + 1}`,
      thumbnail_url: null,
      tags: [],
      published_at: "2026-01-01T00:00:00Z",
      like_count: 0,
      view_count: 0,
      profiles: null,
    }));
    return new Response(JSON.stringify(rows), {
      status: 206,
      headers: { ...headers, "content-range": `${offset}-${end - 1}/${TOTAL}` },
    });
  });
}

let fetchPostsPage: typeof import("../posts").fetchPostsPage;

beforeEach(async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-test-key");
  fakePostgrest();
  ({ fetchPostsPage } = await import("../posts"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("fetchPostsPage", () => {
  it("範囲内のページはそのページの記事を返す", async () => {
    const r = await fetchPostsPage({ page: 2 });
    expect(r.page).toBe(2);
    expect(r.pageCount).toBe(3);
    expect(r.totalCount).toBe(50);
    expect(r.posts.map((p) => p.id)).toEqual(Array.from({ length: 24 }, (_, i) => `post-${25 + i}`));
  });

  it("存在しないページ番号はエラーにせず、最終ページを返す", async () => {
    const r = await fetchPostsPage({ page: 100 });
    expect(r.page).toBe(3);
    expect(r.pageCount).toBe(3);
    expect(r.totalCount).toBe(50);
    expect(r.posts.map((p) => p.id)).toEqual(["post-49", "post-50"]);
  });
});
