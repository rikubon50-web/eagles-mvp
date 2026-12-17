// src/app/roster/[id]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { fetchPlayers } from "@/lib/microcms";
import { cohortLabel, cohortOf } from "@/lib/cohort";
import PlayerGallery from "@/components/PlayerGallery";
import PlayerStrip from "@/components/PlayerStrip";
import BlogCard, { toBlogCardItem } from "@/components/BlogCard";
import { fetchPublishedSummaries } from "@/lib/posts";
import { postsMentioning } from "@/lib/post-player";

// microCMS の選手情報は最長6時間で反映（一覧 /roster は1時間）
export const revalidate = 21600;

// 個別ページを「初回アクセス時に生成してキャッシュ」する（ISR）ための宣言。
// これが無いと動的ルートは毎回サーバー描画になり、revalidate も効かない。
export function generateStaticParams() {
  return [];
}


export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const players = await fetchPlayers();
  const player = players.find((p) => p.id === params.id);
  if (!player) return {};
  const desc = `青山学院大学男子ラクロス部 EAGLES ${player.name}のプロフィール。`;
  return {
    title: player.name,
    description: desc,
    alternates: { canonical: `/roster/${params.id}` },
    openGraph: {
      title: `${player.name}｜青山学院大学男子ラクロス部 EAGLES`,
      description: desc,
      images: player.photo ? [{ url: player.photo.url, width: player.photo.width, height: player.photo.height }] : undefined,
    },
  };
}

export default async function PlayerDetailPage({ params }: { params: { id: string } }) {
  // 取得失敗は throw する。空配列にすると実在する選手まで 404 としてキャッシュされてしまう
  const list = await fetchPlayers();
  const player = list.find((p: any) => p.id === params.id) ?? null;
  if (!player) return notFound();

  const isCoach = player.role === "C";

  // 回遊導線: この選手が登場するブログ（タイトル判定）と、同じ期のメンバー（コーチは他のコーチ）
  // ブログ（Supabase）は別サービスの付属情報なので、落ちていても選手ページ自体は出す
  const allPosts = await fetchPublishedSummaries().catch(() => []);
  const playerPosts = postsMentioning(player.name, allPosts).slice(0, 6);
  const myCohort = cohortOf(player);
  const peers = (list as typeof player[]).filter(
    (p) => p.id !== player.id && (isCoach ? p.role === "C" : p.role !== "C" && cohortOf(p) === myCohort)
  );
  // 長文(コーチ歴/実績)を「年」「【…】」「実績の区切り」で複数行に分割して見やすくする
  const splitEntries = (s: string) =>
    s
      .replace(/\s*(【[^】]*】)\s*/g, "\n$1\n") // 【選手】【コーチ】等を独立した見出し行に
      .replace(/\s+(?=\d{4})/g, "\n") // 西暦(4桁)の前で改行
      .replace(/\)\s+(?=\S)/g, ")\n") // 「(年)」で終わる実績の区切りで改行
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);

  const rows: { label: string; value: string; lines?: string[] }[] = [];
  let usedCommentForFavorite = false;

  if (isCoach) {
    if (player.position)     rows.push({ label: "役職",       value: player.position });
    if (player.univ)         rows.push({ label: "出身大学",   value: player.univ });
    if (player.career)       rows.push({ label: "コーチ歴",   value: player.career, lines: splitEntries(player.career) });
    if (player.achievement)  rows.push({ label: "実績",       value: player.achievement, lines: splitEntries(player.achievement) });
    if (player.organization) rows.push({ label: "組織運営",   value: player.organization });
  } else {
    if (player.position)     rows.push({ label: "役職",               value: player.position });
    if (player.organization) rows.push({ label: "組織運営",           value: player.organization });
    if (player.faculty)      rows.push({ label: "学部・学科",         value: player.faculty });
    if (player.highschool) rows.push({ label: "出身高校",             value: player.highschool });
    if (player.sports)     rows.push({ label: "経験スポーツ",         value: player.sports });

    if (player.favoriteWord) {
      rows.push({ label: "EAGLESの好きなところ", value: player.favoriteWord });
    } else if (player.comment) {
      rows.push({ label: "EAGLESの好きなところ", value: player.comment });
      usedCommentForFavorite = true;
    }

    if (player.hobby)      rows.push({ label: "オフの過ごし方",       value: player.hobby });
  }

  return (
    <>
      {/* ダーク見出し帯 */}
      <div className="relative w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] bg-slate-900 py-10 md:py-14">
        <div className="max-w-4xl mx-auto px-5">
          <Link
            href="/roster"
            className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white transition-colors mb-5"
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            ロスター一覧へ
          </Link>
          <div className="flex items-end gap-4">
            <div>
              {(() => {
                if (player.role === "C") {
                  return <p className="text-slate-400 text-sm mb-1">COACH</p>;
                }
                const c = cohortOf(player);
                return c !== null ? (
                  <p className="text-slate-400 text-sm mb-1">{cohortLabel(c)}</p>
                ) : null;
              })()}
              <h1 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">{player.name}</h1>
              {player.alphabet && (
                <p className="text-slate-400 text-sm mt-2 tracking-widest">{player.alphabet}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* メインコンテンツ */}
      <div className="max-w-4xl mx-auto px-5 py-10 md:py-14">
        <div className="flex flex-col md:flex-row gap-8 md:gap-10 items-start">

          {/* 写真（2枚目があればスライド表示） */}
          <div className="w-full md:w-auto md:flex-shrink-0 md:max-w-[280px]">
            <PlayerGallery
              images={[player.photo, player.photo2].filter(Boolean) as { url: string; width: number; height: number }[]}
              alt={player.name}
            />
          </div>

          {/* プロフィール */}
          <div className="flex-1 min-w-0">
            {rows.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm">
                {rows.map((row, idx) => {
                  const multiline = (row.lines?.length ?? 0) > 1;
                  return (
                    <div
                      key={row.label}
                      className={`flex flex-row${idx < rows.length - 1 ? " border-b border-slate-200" : ""}`}
                    >
                      <div
                        className={`bg-[#0f6536] text-white font-bold text-sm flex ${
                          multiline ? "items-start" : "items-center"
                        } justify-center px-3 py-3 w-[38%] flex-shrink-0 text-center leading-snug`}
                      >
                        {row.label}
                      </div>
                      <div
                        className={`bg-white text-gray-800 font-semibold text-sm sm:text-base flex ${
                          multiline ? "items-start" : "items-center"
                        } px-4 py-3 flex-1 min-w-0 leading-relaxed`}
                      >
                        {multiline ? (
                          <ul className="w-full space-y-1.5">
                            {row.lines!.map((line, i) =>
                              /^【[^】]*】$/.test(line) ? (
                                <li
                                  key={i}
                                  className={`font-bold text-[#0f6536]${i > 0 ? " mt-2.5" : ""}`}
                                >
                                  {line}
                                </li>
                              ) : (
                                <li key={i} className="flex gap-2">
                                  <span className="mt-[0.5em] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#0f6536]" />
                                  <span className="min-w-0">{line}</span>
                                </li>
                              )
                            )}
                          </ul>
                        ) : (
                          row.value
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {player.comment && !usedCommentForFavorite && (
              <div className="mt-6 p-5 md:p-6 bg-slate-50 border border-slate-200 rounded-xl">
                <h2 className="text-xs font-bold text-[#0f6536] uppercase tracking-widest mb-3">Comment</h2>
                <p className="leading-7 text-slate-700 whitespace-pre-line text-base md:text-lg font-semibold">
                  {player.comment}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* この選手のブログ */}
        {playerPosts.length > 0 && (
          <section className="mt-12 pt-8 border-t border-slate-200">
            <div className="mb-4 md:mb-6 flex items-end justify-between">
              <div className="flex items-baseline gap-3">
                <h2 className="section-title text-xl md:text-3xl font-bold">BLOG</h2>
                <span className="text-sm font-bold text-slate-500">{player.name}の記事</span>
              </div>
              <Link href="/blog" className="text-sm font-bold text-[#0f6536] hover:underline">
                すべて見る
              </Link>
            </div>
            <div className="grid gap-0 max-md:divide-y max-md:divide-slate-200 md:grid-cols-3 md:gap-6">
              {playerPosts.map((p) => (
                <BlogCard key={p.id} item={toBlogCardItem(p)} />
              ))}
            </div>
          </section>
        )}

        {/* 同じ期のメンバー */}
        {peers.length > 0 && (
          <div className="mt-12 pt-8 border-t border-slate-200">
            <PlayerStrip
              players={peers}
              heading={isCoach ? "ほかのコーチ" : myCohort !== null ? `同じ${cohortLabel(myCohort)}のメンバー` : "ほかのメンバー"}
            />
          </div>
        )}

        <div className="mt-12 pt-8 border-t border-slate-200">
          <Link href="/roster" className="button-32">
            ロスター一覧へ戻る
          </Link>
        </div>
      </div>
    </>
  );
}
