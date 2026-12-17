"use server";
import { revalidatePath } from "next/cache";
import { createSupabaseServer } from "@/lib/supabase/server";
import { getProfile } from "@/lib/auth";

/** お問い合わせを「対応済み」にする／「未対応」に戻す（admin のみ）。 */
export async function setContactHandled(id: string, done: boolean): Promise<void> {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") throw new Error("権限がありません");

  const supabase = createSupabaseServer();
  const { error } = await supabase
    .from("contact_messages")
    .update(
      done
        ? { status: "done", handled_at: new Date().toISOString(), handled_by_name: profile.name }
        : { status: "new", handled_at: null, handled_by_name: null }
    )
    .eq("id", id);
  if (error) {
    console.error("setContactHandled failed:", error);
    throw new Error("更新に失敗しました。時間をおいて再度お試しください");
  }
  // 一覧と、上部タブ・管理メニューの未対応件数を更新
  revalidatePath("/admin", "layout");
}
