import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import { sortMembers, toMember, type Member } from "@/lib/members";
import { setMemberRole } from "./actions";
import RoleButton from "./RoleButton";

export const dynamic = "force-dynamic";

function formatJstDate(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).format(new Date(iso));
}

function MemberRow({ m, isSelf }: { m: Member; isSelf: boolean }) {
  const isAdmin = m.role === "admin";
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-bold text-slate-900 break-words">
          {m.name}
          <span
            className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${
              isAdmin ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
            }`}
          >
            {isAdmin ? "管理者" : "部員"}
          </span>
        </p>
        {m.joinedAt && <p className="mt-0.5 text-xs text-slate-500">{formatJstDate(m.joinedAt)} に登録</p>}
      </div>
      {isSelf ? (
        <span className="shrink-0 text-xs text-slate-500">自分（変更できません）</span>
      ) : (
        <form action={setMemberRole.bind(null, m.userId, isAdmin ? "member" : "admin")}>
          <RoleButton isAdmin={isAdmin} />
        </form>
      )}
    </li>
  );
}

export default async function AdminMembersPage() {
  const profile = await getProfile();
  if (!profile) redirect("/admin/login");
  if (profile.role !== "admin") redirect("/admin");

  const { data, error } = await createSupabaseServer().rpc("list_members");
  if (error) console.error("AdminMembersPage: list failed", error);
  const members = sortMembers((data ?? []).map(toMember));
  const admins = members.filter((m) => m.role === "admin");
  const others = members.filter((m) => m.role !== "admin");

  return (
    <div className="max-w-2xl mx-auto pt-8 px-4 pb-16">
      <h1 className="text-2xl font-bold text-slate-900">メンバー</h1>
      <p className="mt-1 text-sm text-slate-600">
        管理画面に登録している人の一覧です。管理者は、星取表・試合情報の編集とお問い合わせ（氏名・連絡先を含む）の確認ができます。
      </p>
      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
        管理者にするのは、幹部や広報など必要な人だけにしてください。代替わりや卒部のときは「管理者を外す」を押してください。
      </p>

      {error ? (
        <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          一覧を読み込めませんでした。時間をおいて再度開いてください。
        </p>
      ) : (
        <>
          <h2 className="mt-8 text-sm font-bold text-slate-700">管理者（{admins.length}人）</h2>
          <ul className="mt-2 space-y-2">
            {admins.map((m) => (
              <MemberRow key={m.userId} m={m} isSelf={m.userId === profile.userId} />
            ))}
          </ul>

          <h2 className="mt-8 text-sm font-bold text-slate-700">部員（{others.length}人）</h2>
          {others.length === 0 ? (
            <p className="mt-2 rounded-lg border border-slate-200 bg-white px-4 py-5 text-center text-sm text-slate-600">
              管理者以外に登録している人はいません。
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {others.map((m) => (
                <MemberRow key={m.userId} m={m} isSelf={false} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
