import { notFound } from "next/navigation";
import { fetchPlayers } from "@/lib/microcms";

// 存在しない選手IDを、正しく「404」で返すための門番。
// 理由は blog/[id]/layout.tsx と同じ（loading.tsx の内側の notFound() は HTTP 200 になる）。
export default async function PlayerDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  // 取得失敗は throw（前回成功したページが残る）。一覧に居ないときだけ 404。
  const players = await fetchPlayers();
  if (!players.some((p) => p.id === params.id)) notFound();
  return <>{children}</>;
}
