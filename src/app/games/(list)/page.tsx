// src/app/games/page.tsx
import type { Metadata } from "next";
import { fetchGamesLive, fetchGamesUpcoming, fetchGamesArchive } from "@/lib/games";
import GameCard from "@/components/GameCard";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "試合日程・結果",
  description:
    "青山学院大学男子ラクロス部 EAGLES の試合日程・結果一覧。関東学生リーグ戦などの最新スケジュールとスコアを掲載しています。",
  alternates: { canonical: "/games" },
  openGraph: {
    title: "試合日程・結果｜青山学院大学男子ラクロス部 EAGLES",
    description: "青山学院大学男子ラクロス部 EAGLES の試合日程・結果一覧です。",
    type: "website",
    images: [{ url: "/img/og-default.png", width: 1200, height: 630, alt: "青山学院大学男子ラクロス部 EAGLES" }],
  },
};

export default async function GamesListPage() {
  // 取得失敗は throw する（ISR が前回成功したページを出し続ける。空の一覧で上書きしない）
  const [live, upcoming, archive] = await Promise.all([
    fetchGamesLive(),
    fetchGamesUpcoming(),
    fetchGamesArchive(),
  ]);

  return (
    <div className="space-y-6 md:space-y-12">
      <h1 className="section-title text-2xl md:text-4xl font-bold mb-4 md:mb-6 mt-6 md:mt-12">GAME SCHEDULE</h1>

      {/* 進行中の試合（あるときだけ最上部に表示） */}
      {live.length > 0 && (
        <section>
          <h2 className="section-title text-xl md:text-3xl font-bold mb-4 md:mb-6">試合速報</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {live.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>
      )}

      {/* これからの試合 */}
      <section>
        <h2 className="section-title text-xl md:text-3xl font-bold mb-4 md:mb-6">UPCOMING</h2>
        {upcoming.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {upcoming.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        ) : (
          <p className="text-slate-500">予定されている試合はありません。</p>
        )}
      </section>

      {/* 終了した試合 */}
      <section>
        <h2 className="section-title text-xl md:text-3xl font-bold mb-4 md:mb-6">RESULTS</h2>
        {archive.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {archive.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        ) : (
          <p className="text-slate-500">まだ試合結果はありません。</p>
        )}
      </section>
    </div>
  );
}