// 部員アカウントの権限管理（/admin/members）。
// 実際の許可・拒否はデータベース側の関数（supabase/member-roles.sql）が決める。
// ここは画面とサーバーアクションで同じ判定・同じ文言を使うための共通ロジック。

export type MemberRole = "member" | "admin";

export type Member = {
  userId: string;
  name: string;
  role: MemberRole;
  joinedAt: string | null;
};

export function toMember(r: any): Member {
  return {
    userId: r.user_id,
    name: r.name,
    role: r.role === "admin" ? "admin" : "member",
    joinedAt: r.joined_at ?? null,
  };
}

/** 管理者を先に、その中では登録が新しい順。 */
export function sortMembers(list: Member[]): Member[] {
  return [...list].sort((a, b) => {
    if (a.role !== b.role) return a.role === "admin" ? -1 : 1;
    return (b.joinedAt ?? "").localeCompare(a.joinedAt ?? "");
  });
}

/** 権限変更を受け付けられない理由。問題なければ null。 */
export function roleChangeError(input: {
  actorId: string;
  actorRole: MemberRole;
  targetId: string;
  role: MemberRole;
}): string | null {
  if (input.actorRole !== "admin") return "権限がありません";
  if (input.role !== "admin" && input.role !== "member") return "指定できない権限です";
  if (!input.targetId) return "対象の部員が見つかりません";
  if (input.targetId === input.actorId) return "自分自身の権限は変更できません";
  return null;
}
