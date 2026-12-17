import { fetchPlayers } from "@/lib/microcms";
import PlayerCard from "@/components/PlayerCard";
import Link from "next/link";

export default async function RosterSection({ dark = false }: { dark?: boolean }) {
  // 取得失敗は throw する（トップ全体が前回成功した内容のまま残る。空のセクションで上書きしない）
  const players = await fetchPlayers();
  return (
    <section>
      <h2 className={`section-title text-2xl md:text-4xl font-bold mb-4 md:mb-6 ${dark ? "text-white" : ""}`}>ROSTER</h2>
      {players && players.length > 0 ? (
        <div className="grid grid-flow-col auto-cols-[minmax(50%,_1fr)] md:auto-cols-[minmax(33.333%,_1fr)] lg:auto-cols-[minmax(25%,_1fr)] gap-4 overflow-x-auto scrollbar-none pb-2">
          {players.slice(0, 6).map((p) => (
            <PlayerCard key={p.id} player={p} />
          ))}
        </div>
      ) : (
        <p className={dark ? "text-slate-400" : "text-slate-700"}>選手データはまだありません。</p>
      )}
      <div className="mt-6">
        <Link href="/roster" className={`button-32 ${dark ? "button-32-dark" : ""}`}>選手一覧を見る</Link>
      </div>
    </section>
  );
}
