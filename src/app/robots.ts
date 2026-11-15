import type { MetadataRoute } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://aoyamaeagles.com";

// 学習用AIクローラーとSEO調査系クローラー。巡回量が多い割に来訪者を連れてこないため遮断する。
// 検索エンジン（Google / Bing / Yahoo）と、AI検索の回答用クローラー（OAI-SearchBot 等）は許可のまま。
const BLOCKED_BOTS = [
  "GPTBot",
  "ClaudeBot",
  "anthropic-ai",
  "CCBot",
  "Bytespider",
  "Amazonbot",
  "meta-externalagent",
  "Applebot-Extended",
  "Diffbot",
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
  "PetalBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // /blog? … ページ送り・タグ・検索結果（動的ページ。記事本体は sitemap から辿れる）
        disallow: ["/api/", "/admin/", "/blog?", "/blog/search"],
      },
      { userAgent: BLOCKED_BOTS, disallow: "/" },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
