import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { createSupabaseServer } from "@/lib/supabase/server";
import { CONTACT_SELECT, toContactMessage, type ContactMessage } from "@/lib/contact-messages";
import { setContactHandled } from "./actions";
import HandleButton from "./HandleButton";

export const dynamic = "force-dynamic";

// 一度に表示する件数。対応済みは新しい順にここまで（古いものはデータベースには残っている）
const LIMIT = 100;

function formatJst(iso: string): string {
  return new Date(iso).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MessageCard({ m }: { m: ContactMessage }) {
  const done = m.status === "done";
  const reply = `mailto:${m.email}?subject=${encodeURIComponent("【青山学院大学男子ラクロス部】お問い合わせの件")}`;
  return (
    <li className={`rounded-xl border bg-white px-4 py-4 shadow-sm ${done ? "border-slate-200" : "border-emerald-300"}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${
            done ? "bg-slate-100 text-slate-600" : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {done ? "対応済み" : "未対応"}
        </span>
        <span className="text-xs text-slate-500">{formatJst(m.createdAt)}</span>
      </div>

      <p className="mt-2 font-bold text-slate-900 break-words">{m.name}</p>
      <p className="mt-1 text-sm text-slate-700 break-all">
        <a href={reply} className="text-emerald-700 underline">{m.email}</a>
        {m.phone && (
          <>
            <span className="mx-2 text-slate-300">|</span>
            <a href={`tel:${m.phone}`} className="text-emerald-700 underline">{m.phone}</a>
          </>
        )}
      </p>

      <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-slate-50 px-3 py-3 text-sm leading-relaxed text-slate-800">
        {m.message}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          {done && m.handledAt
            ? `${m.handledByName ?? "管理者"} さんが ${formatJst(m.handledAt)} に対応済みにしました`
            : "メールアドレスを押すと返信メールを作成できます"}
        </p>
        <form action={setContactHandled.bind(null, m.id, !done)}>
          <HandleButton done={done} />
        </form>
      </div>
    </li>
  );
}

export default async function AdminContactPage({
  searchParams,
}: {
  searchParams: { show?: string };
}) {
  const profile = await getProfile();
  if (!profile) redirect("/admin/login");
  if (profile.role !== "admin") redirect("/admin");

  const showDone = searchParams.show === "done";
  const supabase = createSupabaseServer();

  const [list, newCount] = await Promise.all([
    supabase
      .from("contact_messages")
      .select(CONTACT_SELECT)
      .eq("status", showDone ? "done" : "new")
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);

  const failed = Boolean(list.error);
  if (list.error) console.error("AdminContactPage: list failed", list.error);
  const messages = (list.data ?? []).map(toContactMessage);
  const unhandled = newCount.count ?? 0;

  const tab = (active: boolean) =>
    `rounded-full px-4 py-1.5 text-sm font-bold ${
      active ? "bg-slate-900 text-white" : "border border-slate-300 text-slate-600 hover:border-slate-500"
    }`;

  return (
    <div className="max-w-2xl mx-auto pt-8 px-4 pb-16">
      <h1 className="text-2xl font-bold text-slate-900">お問い合わせ</h1>
      <p className="mt-1 text-sm text-slate-600">
        サイトのお問い合わせフォームから届いた内容です。氏名・連絡先を含むため、管理者だけが見られます。
      </p>

      <div className="mt-5 flex gap-2">
        <Link href="/admin/contact" className={tab(!showDone)}>
          未対応（{unhandled}）
        </Link>
        <Link href="/admin/contact?show=done" className={tab(showDone)}>
          対応済み
        </Link>
      </div>

      {failed ? (
        <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          一覧を読み込めませんでした。時間をおいて再度開いてください。
        </p>
      ) : messages.length === 0 ? (
        <p className="mt-6 rounded-lg border border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-600">
          {showDone ? "対応済みのお問い合わせはまだありません。" : "未対応のお問い合わせはありません。"}
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {messages.map((m) => (
            <MessageCard key={m.id} m={m} />
          ))}
        </ul>
      )}

      {messages.length === LIMIT && (
        <p className="mt-4 text-xs text-slate-500">新しい順に{LIMIT}件まで表示しています。</p>
      )}
    </div>
  );
}
