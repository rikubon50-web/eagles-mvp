// src/app/news/[id]/page.tsx
import { optimizeBodyImages } from "@/lib/image-url";
import type { Metadata } from "next";
import Link from "next/link";
import { fetchNewsById } from "@/lib/microcms";
import { newsCategoryColor } from "@/lib/category";
import { notFound } from "next/navigation";

export const revalidate = 21600;

// 個別ページを「初回アクセス時に生成してキャッシュ」する（ISR）ための宣言。
// これが無いと動的ルートは毎回サーバー描画になり、revalidate も効かない。
export function generateStaticParams() {
  return [];
}


const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://aoyamaeagles.com";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const item = await fetchNewsById(params.id);
  if (!item) return {};
  const desc = item.excerpt ?? item.body.replace(/<[^>]+>/g, "").slice(0, 120);
  return {
    title: item.title,
    description: desc,
    alternates: { canonical: `/news/${params.id}` },
    openGraph: {
      title: item.title,
      description: desc,
      type: "article",
      url: `${SITE_URL}/news/${params.id}`,
      publishedTime: item.publishedAt,
      images: [{ url: "/img/og-default.png", width: 1200, height: 630, alt: "青山学院大学男子ラクロス部 EAGLES" }],
    },
  };
}

export default async function NewsDetailPage({ params }: { params: { id: string } }) {
  const item = await fetchNewsById(params.id);
  if (!item) return notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: item.title,
    datePublished: item.publishedAt,
    dateModified: item.publishedAt,
    description: item.excerpt ?? item.body.replace(/<[^>]+>/g, "").slice(0, 120),
    mainEntityOfPage: `${SITE_URL}/news/${item.id}`,
    author: { "@type": "SportsTeam", name: "青山学院大学男子ラクロス部 EAGLES" },
    publisher: {
      "@type": "Organization",
      name: "青山学院大学男子ラクロス部 EAGLES",
      logo: { "@type": "ImageObject", url: `${SITE_URL}/img/logo.png` },
    },
  };

  const fullWidth = "relative w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw]";
  const innerCls = "max-w-6xl lg:max-w-7xl xl:max-w-[95rem] 2xl:max-w-[100rem] mx-auto px-6";
  const badgeColor = newsCategoryColor(item.category);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* ダーク見出し帯 */}
      <div className={`${fullWidth} bg-slate-900 py-12`}>
        <div className={innerCls}>
          {/* パンくず */}
          <Link href="/news" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white transition-colors mb-6">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            ニュース一覧へ
          </Link>

          {/* カテゴリ + 日付 */}
          <div className="flex items-center gap-3 mb-4">
            <span className={`${badgeColor} text-white text-xs font-bold px-3 py-1 rounded-full tracking-wider`}>
              {item.category}
            </span>
            <time className="text-slate-400 text-sm">
              {new Date(item.publishedAt).toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" })}
            </time>
          </div>

          {/* タイトル */}
          <h1 className="text-2xl md:text-4xl font-extrabold text-white leading-snug">
            {item.title}
          </h1>
        </div>
      </div>

      {/* 本文エリア */}
      <div className="pt-16 pb-16 md:pt-20 md:pb-20">
        <div className="max-w-3xl mx-auto">
          <article
            className="prose prose-slate prose-lg [overflow-wrap:anywhere] prose-headings:font-bold prose-a:text-[#0f6536] prose-a:no-underline hover:prose-a:underline prose-img:rounded-xl prose-img:shadow-md prose-img:mt-8"
            dangerouslySetInnerHTML={{ __html: optimizeBodyImages(item.body ?? "") }}
          />

          <div className="mt-12 pt-8 border-t border-slate-200">
            <Link href="/news" className="button-32">
              ニュース一覧へ戻る
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
