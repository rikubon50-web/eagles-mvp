import { LEAGUE_TITLE } from "@/lib/standings";

type StandingRow = Record<string, string>;

// 見出し: [通常の表記, 幅が狭いときの短い表記]
const HEADERS: [string, string?][] = [
  ["順位"],
  ["大学名"],
  ["勝点"],
  ["試合数", "試合"],
  ["総得点", "得点"],
  ["得失点差", "得失差"],
];

function BlockTable({ title, rows }: { title: string; rows: StandingRow[] }) {
  return (
    <div>
      {/* ブロック見出し帯 */}
      <div className="bg-slate-100 border-b border-slate-200 px-4 py-3 text-center font-bold text-slate-800">
        {title}
      </div>

      {/* テーブル本体（全列を中央寄せ） */}
      <div className="relative overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="text-slate-700">
              {/* lg未満（タブレット幅の2カラム）は短い表記にして1行に収める */}
              {HEADERS.map(([full, short]) => (
                <th
                  key={full}
                  scope="col"
                  className="border-b border-slate-200 px-2 lg:px-3 py-2 text-xs lg:text-sm font-semibold text-center whitespace-nowrap"
                >
                  {short ? (
                    <>
                      <span className="lg:hidden" aria-hidden="true">{short}</span>
                      <span className="sr-only lg:not-sr-only">{full}</span>
                    </>
                  ) : (
                    full
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={i}
                className={
                  (r.university ?? "").trim() === "青山学院大学"
                    ? "bg-emerald-50 font-bold"
                    : "even:bg-white odd:bg-white"
                }
              >
                <td className="border-t border-slate-200 px-2 lg:px-3 py-3 font-extrabold text-3xl md:text-4xl text-slate-900 text-center">
                  {r.rank}
                </td>
                <td className="border-t border-slate-200 px-2 lg:px-3 py-3 text-lg md:text-xl font-bold text-slate-900 text-center">
                  <div className="min-h-[3.5rem] md:min-h-[3.75rem] flex items-center justify-center leading-snug">
                    {r.university}
                  </div>
                </td>
                <td className="border-t border-slate-200 px-2 lg:px-3 py-3 text-center">{r.points}</td>
                <td className="border-t border-slate-200 px-2 lg:px-3 py-3 text-center">{r.games}</td>
                <td className="border-t border-slate-200 px-2 lg:px-3 py-3 text-center">{r.gf}</td>
                <td className="border-t border-slate-200 px-2 lg:px-3 py-3 text-center">{r.diff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function StandingsBoard({ rows, updatedAt, leagueTitle = LEAGUE_TITLE }: { rows: StandingRow[]; updatedAt?: string; leagueTitle?: string }) {
  const A = rows.filter((r) => (r.block ?? "").toUpperCase() === "A");
  const B = rows.filter((r) => (r.block ?? "").toUpperCase() === "B");

  return (
    <section className="not-prose">
      {/* 外枠：左右とも太線／角丸／オーバーフロー隠し */}
      <div className="rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* 上部 濃紺帯に STANDINGS */}
        <div className="bg-slate-900 text-white text-center py-6 px-4">
          <h2
            className="tracking-widest text-4xl md:text-6xl font-extrabold text-white"
            style={{ fontFamily: "var(--font-heading), inherit" }}
          >
            STANDINGS
          </h2>
        </div>

        {/* 2カラム（中央仕切りも太線） */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <BlockTable title={`${leagueTitle} Aブロック`} rows={A} />
          <BlockTable title={`${leagueTitle} Bブロック`} rows={B} />
        </div>

      </div>
        {/* 更新日（管理画面の保存時に自動更新） */}
        {updatedAt && updatedAt.trim() && (
          <div className="text-right px-4 py-3 text-sm text-slate-600">
            更新日：{updatedAt}
          </div>
        )}
    </section>
  );
}