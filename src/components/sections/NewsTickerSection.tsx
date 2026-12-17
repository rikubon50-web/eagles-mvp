import { fetchNewsList } from "@/lib/microcms";
import NewsTicker from "@/components/NewsTicker";
import type { News } from "@/lib/microcms";

export default async function NewsTickerSection() {
  // 取得失敗は throw する（トップ全体が前回成功した内容のまま残る）
  const news = await fetchNewsList();
  const tickerItems = news.slice(0, 20).map((n: News) => ({
    id: n.id,
    title: n.title,
    excerpt: n.excerpt ?? "",
    body: n.body,
    category: n.category,
    publishedAt: n.publishedAt,
  }));
  return <NewsTicker items={tickerItems} />;
}
