// src/app/blog/search/page.tsx
// 絞り込み・ページ送り付きのブログ一覧（動的）。URL は /blog?page=2 や /blog?tag=... のままで、
// next.config.js の rewrites がクエリ付きの /blog をここへ内部転送する。
import type { Metadata } from "next";
import BlogListView from "../../BlogListView";

export const metadata: Metadata = {
  title: "ブログ",
  alternates: { canonical: "/blog" },
  // ページ送り・絞り込み結果は検索エンジンに載せない（記事本体は sitemap から辿れる）
  robots: { index: false, follow: true },
};

function toSingle(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default function BlogSearchPage({
  searchParams,
}: {
  searchParams: { page?: string | string[]; q?: string | string[]; tag?: string | string[] };
}) {
  const q = toSingle(searchParams.q)?.trim() || undefined;
  const tag = toSingle(searchParams.tag)?.trim() || undefined;
  const pageParam = Number(toSingle(searchParams.page)) || 1;
  return <BlogListView q={q} tag={tag} pageParam={pageParam} />;
}
