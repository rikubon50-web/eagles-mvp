import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import { logout } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const profile = await getProfile();
  if (!profile) redirect("/admin/login");

  const isAdmin = profile.role === "admin";

  // 未対応のお問い合わせ件数（スマホでは上部タブが画面外に隠れるので、ここにも出す）
  let contactNewCount = 0;
  if (isAdmin) {
    const { count } = await createSupabaseServer()
      .from("contact_messages")
      .select("id", { count: "exact", head: true })
      .eq("status", "new");
    contactNewCount = count ?? 0;
  }

  const menu = [
    {
      href: "/admin/blog",
      title: "ブログ",
      desc: "記事の作成・編集（部員全員）",
      show: true,
    },
    {
      href: "/admin/analytics",
      title: "アクセス解析",
      desc: "サイトの閲覧数・人気ページ（部員全員）",
      show: true,
    },
    {
      href: "/admin/standings",
      title: "星取表",
      desc: "リーグ戦の順位・勝点の編集",
      show: isAdmin,
    },
    {
      href: "/admin/games",
      title: "試合情報",
      desc: "試合の追加・スコア・相手ロゴの編集",
      show: isAdmin,
    },
    {
      href: "/admin/contact",
      title: "お問い合わせ",
      desc: "フォームから届いた内容の確認と対応状況の管理",
      show: isAdmin,
      badge: contactNewCount > 0 ? `未対応 ${contactNewCount}件` : undefined,
    },
    {
      href: "/admin/members",
      title: "メンバー",
      desc: "登録している人の一覧と、管理者の追加・解除",
      show: isAdmin,
    },
  ].filter((m) => m.show);

  return (
    <div className="max-w-md mx-auto pt-10 px-4 pb-16">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">管理メニュー</h1>
      <p className="text-sm text-slate-600 mb-8">{profile.name} さんとしてログイン中</p>

      <div className="space-y-3">
        {menu.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className="block rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm hover:border-emerald-500 transition-colors"
          >
            <span className="flex items-center gap-2 font-bold text-slate-900">
              {m.title}
              {"badge" in m && m.badge && (
                <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">{m.badge}</span>
              )}
            </span>
            <span className="block text-sm text-slate-600">{m.desc}</span>
          </Link>
        ))}
      </div>

      {!isAdmin && (
        <p className="mt-4 text-xs text-slate-500">
          星取表・試合情報の編集とお問い合わせの確認は管理者のみ利用できます。必要な場合は、管理者の部員に「メンバー」から権限をつけてもらってください。
        </p>
      )}

      <div className="mt-10 flex items-center justify-between text-sm">
        <Link href="/" className="text-emerald-700 underline">
          公開サイトを見る
        </Link>
        <form action={logout}>
          <button className="text-slate-500 underline">ログアウト</button>
        </form>
      </div>
    </div>
  );
}
