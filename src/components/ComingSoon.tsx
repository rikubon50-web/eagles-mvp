import Link from "next/link";
import InstagramFollowCard from "@/components/InstagramFollowCard";

// サポート系ページの「準備中」ビジュアル（2026-09 シーズン終了に伴い、
// ファンクラブ・サポート制度を再設計中）。公開再開時は support/_archive/ の
// 旧ページを戻す。フォーム・問い合わせ導線は意図的に置いていない。
export default function ComingSoon({
  eyebrow,
  title,
  message,
}: {
  eyebrow: string;
  title: string;
  message: string;
}) {
  return (
    <div className="relative w-screen left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] -mt-0 overflow-hidden bg-slate-900 text-white">
      {/* 背景の緑のにじみ */}
      <div aria-hidden className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#0f6536] opacity-40 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-emerald-400 opacity-20 blur-3xl" />

      <div className="relative mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-6 py-20 text-center md:py-28">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-emerald-300">{eyebrow}</p>
        <h1
          className="mt-4 text-5xl font-bold tracking-wider text-white md:text-7xl"
          style={{ fontFamily: "var(--font-heading), ui-sans-serif, system-ui, sans-serif" }}
        >
          {title}
        </h1>
        <p
          className="mt-3 text-2xl font-bold tracking-[0.2em] text-emerald-300 md:text-3xl"
          style={{ fontFamily: "var(--font-heading), ui-sans-serif, system-ui, sans-serif" }}
        >
          COMING SOON
        </p>
        <p className="mt-8 max-w-xl text-base leading-relaxed text-slate-300 md:text-lg">{message}</p>

        <div className="mt-12 w-full max-w-md text-left">
          <InstagramFollowCard />
        </div>

        <Link href="/" className="mt-10 text-sm font-bold text-slate-400 hover:text-white">
          ← ホームへ戻る
        </Link>
      </div>
    </div>
  );
}
