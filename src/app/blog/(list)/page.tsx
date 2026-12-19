// src/app/blog/page.tsx
// 絞り込みなしの一覧（1ページ目）。searchParams を読まないので静的に生成・キャッシュされる。
// ?page / ?q / ?tag 付きの /blog は next.config.js の rewrites で /blog/search（動的）へ回す。
// 以前は searchParams 参照のため全アクセスがサーバー描画になり、Vercelの関数実行を消費していた。
import type { Metadata } from "next";
import BlogListView from "../BlogListView";

// 記事の保存・削除時は admin/blog/actions.ts の revalidatePath("/blog") で即時更新される
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "ブログ",
  description:
    "青山学院大学男子ラクロス部 EAGLES のブログ一覧。部員・スタッフによる日々の活動やチームの様子をお届けします。",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "ブログ｜青山学院大学男子ラクロス部 EAGLES",
    description: "青山学院大学男子ラクロス部 EAGLES のブログ一覧です。",
    type: "website",
    images: [{ url: "/img/og-default.png", width: 1200, height: 630, alt: "青山学院大学男子ラクロス部 EAGLES" }],
  },
};

export default function BlogListPage() {
  return <BlogListView />;
}
