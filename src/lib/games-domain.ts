import { z } from "zod";

const score = z.number().int().min(0).nullable();

export const gameInputSchema = z
  .object({
    title: z.string().trim().min(1, "大会名を入力してください").max(120),
    startAt: z.string().min(1, "日時を入力してください"),
    venue: z.string().trim().max(120),
    opponent: z.string().trim().min(1, "相手校を入力してください").max(60),
    status: z.enum(["scheduled", "live", "finished", "postponed"]),
    ourScore: score,
    oppScore: score,
    note: z.string().max(2000),
    opponentLogoUrl: z.string().url().nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.status === "finished" && (v.ourScore == null || v.oppScore == null)) {
      ctx.addIssue({ code: "custom", message: "終了した試合は両チームのスコアが必要です", path: ["ourScore"] });
    }
  })
  .transform((v) =>
    // finished は両スコア必須（superRefine 済み）。live は途中経過なので
    // 空欄可・片方だけでも可として入力値をそのまま保持する。
    // それ以外（scheduled / postponed）はスコアを null に正規化する。
    v.status === "finished" || v.status === "live"
      ? v
      : { ...v, ourScore: null, oppScore: null }
  );
export type GameInput = z.infer<typeof gameInputSchema>;

export function deriveResult(
  status: string, ourScore: number | null, oppScore: number | null
): "win" | "lose" | "draw" | null {
  if (status !== "finished" || ourScore == null || oppScore == null) return null;
  if (ourScore > oppScore) return "win";
  if (ourScore < oppScore) return "lose";
  return "draw";
}

// ホームの試合カード（最大2枚）に何を出すかを決める。
// 速報 → 予定 の順。どちらも無いときは、終了した試合を新しい順に出して枠を埋める。
// archive は新しい順に並んでいる前提。
export function pickHomeGames<T extends { status: string }>(
  live: T[],
  upcoming: T[],
  archive: T[],
  max = 2
): { heading: string; games: T[] } {
  const current = [...live, ...upcoming];
  if (current.length > 0) {
    return { heading: live.length > 0 ? "試合速報" : "UPCOMING", games: current.slice(0, max) };
  }
  const finished = archive.filter((g) => g.status === "finished").slice(0, max);
  if (finished.length === 0) return { heading: "UPCOMING", games: [] };
  return { heading: finished.length > 1 ? "RECENT RESULTS" : "RECENT RESULT", games: finished };
}
