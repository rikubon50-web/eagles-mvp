import { getProfile } from "@/lib/auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import AdminNav from "./AdminNav";

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();

  // 未対応のお問い合わせ件数（admin のタブに表示）。取得できなくても管理画面は開けるよう 0 扱い
  let contactNewCount = 0;
  if (profile?.role === "admin") {
    const { count } = await createSupabaseServer()
      .from("contact_messages")
      .select("id", { count: "exact", head: true })
      .eq("status", "new");
    contactNewCount = count ?? 0;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {profile && <AdminNav role={profile.role} contactNewCount={contactNewCount} />}
      {children}
    </div>
  );
}
