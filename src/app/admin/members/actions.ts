"use server";
import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";
import { roleChangeError, type MemberRole } from "@/lib/members";

/** 部員を管理者にする／管理者から外す（admin のみ。自分自身は変更不可）。 */
export async function setMemberRole(userId: string, role: MemberRole): Promise<void> {
  const profile = await getProfile();
  if (!profile) throw new Error("権限がありません");

  const problem = roleChangeError({
    actorId: profile.userId,
    actorRole: profile.role,
    targetId: userId,
    role,
  });
  if (problem) throw new Error(problem);

  // 最終的な許可・拒否はデータベース側の関数が行う（ここを通らずに呼ばれても同じ判定になる）
  const { error } = await createSupabaseServer().rpc("set_member_role", {
    p_user_id: userId,
    p_role: role,
  });
  if (error) {
    console.error("setMemberRole failed:", error);
    throw new Error("更新に失敗しました。時間をおいて再度お試しください");
  }
  revalidatePath("/admin", "layout");
}
