// ブログ一覧の本体（サーバーコンポーネント）。
// /blog（絞り込みなし・静的キャッシュ）と /blog/search（?page / ?q / ?tag 付き・動的）で共用する。
import { fetchPostsPage, collectTags } from "@/lib/posts";
import BlogFilterList from "@/components/BlogFilterList";
import BlogCard, { toBlogCardItem } from "@/components/BlogCard";
import Pagination from "@/components/Pagination";

export default async function BlogListView({
  q,
  tag,
  pageParam = 1,
}: {
  q?: string;
  tag?: string;
  pageParam?: number;
}) {
  const [{ posts, totalCount, pageCount, page }, tags] = await Promise.all([
    fetchPostsPage({ page: pageParam, q, tag }).catch(() => ({
      posts: [],
      totalCount: 0,
      pageCount: 1,
      page: 1,
    })),
    collectTags().catch(() => [] as string[]),
  ]);

  return (
    <div className="space-y-4 md:space-y-8">
      <h1 className="section-title text-2xl md:text-4xl font-bold mb-4 md:mb-6 mt-6 md:mt-12">BLOG</h1>

      <BlogFilterList tags={tags} q={q ?? ""} tag={tag ?? null} />

      {/* 件数表示 */}
      <p className="text-sm text-slate-500 mb-3 md:mb-6">{totalCount}件</p>

      {/* 一覧 */}
      {posts.length > 0 ? (
        <div className="grid gap-0 max-md:divide-y max-md:divide-slate-200 md:grid-cols-3 md:gap-6">
          {posts.map((p) => (
            <BlogCard key={p.id} item={toBlogCardItem(p)} />
          ))}
        </div>
      ) : (
        <p className="text-slate-500">該当する記事が見つかりませんでした。</p>
      )}

      <Pagination page={page} pageCount={pageCount} basePath="/blog" params={{ q, tag }} />
    </div>
  );
}
