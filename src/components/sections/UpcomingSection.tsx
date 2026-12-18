import { fetchGamesArchive, fetchGamesLive, fetchGamesUpcoming } from "@/lib/games";
import { pickHomeGames } from "@/lib/games-domain";
import GameCard from "@/components/GameCard";
import Link from "next/link";

export default async function UpcomingSection() {
  // 取得失敗は throw する（トップ全体が前回成功した内容のまま残る）
  const [live, upcoming] = await Promise.all([
    fetchGamesLive(),
    fetchGamesUpcoming(),
  ]);
  // 速報・予定が無いときは、直近の終了した試合（最大2件）で枠を埋める
  const archive = live.length + upcoming.length === 0 ? await fetchGamesArchive() : [];
  const { heading, games } = pickHomeGames(live, upcoming, archive);
  return (
    <section>
      <h2 className="section-title text-2xl md:text-4xl font-bold mb-4 md:mb-6">{heading}</h2>
      {games.length > 0 ? (
        <div className="grid md:grid-cols-2 gap-4">
          {games.map((g) => (
            <GameCard key={g.id} game={g} compact />
          ))}
        </div>
      ) : (
        <p className="text-slate-500">予定されている試合はありません。</p>
      )}
      <Link href="/games" className="button-32 mt-4">すべての試合を見る</Link>
    </section>
  );
}
