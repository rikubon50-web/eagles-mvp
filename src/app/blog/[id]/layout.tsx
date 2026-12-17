import { notFound } from "next/navigation";
import { fetchPostById } from "@/lib/posts";

// 存在しない記事IDを、正しく「404」で返すための門番。
// page.tsx の notFound() は loading.tsx（読み込み中の骨組み）の内側で動くため、
// そのままだと HTTP 200 のまま「見つかりません」画面が出てしまう（検索エンジンに正常ページ扱いされる）。
// layout は loading.tsx の外側なので、ここで判定すれば本物の 404 になる。
// 同じ理由で、一覧用の loading.tsx は (list) フォルダに入れて、このページを包まないようにしている。
export default async function BlogDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  // 取得失敗は throw（前回成功したページが残る）。null のときだけ 404。
  const post = await fetchPostById(params.id);
  if (!post) notFound();
  return <>{children}</>;
}
