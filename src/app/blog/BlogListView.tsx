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
  // 取得失敗は握りつぶさず throw する。/blog（静的）は前回成功したページが残り、
  // /blog/search（動的）はエラーページになる。「0件」で上書きしないための方針（2026-12の障害対応）。
  const [{ posts, totalCount, pageCount, page }, tags] = await Promise.all([
    fetchPostsPage({ page: pageParam, q, tag }),
    collectTags(),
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
