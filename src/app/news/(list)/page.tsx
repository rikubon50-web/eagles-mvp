// src/app/news/page.tsx
import type { Metadata } from "next";
import { fetchNewsList } from "@/lib/microcms";
import NewsFilterList from "@/components/NewsFilterList";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "ニュース・お知らせ",
  description:
    "青山学院大学男子ラクロス部 EAGLES のお知らせ・ニュース一覧。試合結果、新歓、活動情報などを発信しています。",
  alternates: { canonical: "/news" },
  openGraph: {
    title: "ニュース・お知らせ｜青山学院大学男子ラクロス部 EAGLES",
    description: "青山学院大学男子ラクロス部 EAGLES のお知らせ・ニュース一覧です。",
    type: "website",
    images: [{ url: "/img/og-default.png", width: 1200, height: 630, alt: "青山学院大学男子ラクロス部 EAGLES" }],
  },
};

export default async function NewsListPage() {
  // 取得失敗は throw する（ISR が前回成功したページを出し続ける）
  const news = await fetchNewsList();

  return (
    <div className="space-y-8">
      <h1 className="section-title text-3xl md:text-4xl font-bold mb-6 mt-12">NEWS</h1>

      {news.length > 0 ? (
        <NewsFilterList news={news} />
      ) : (
        <p className="text-slate-500">ニュース記事はまだありません。</p>
      )}
    </div>
  );
}