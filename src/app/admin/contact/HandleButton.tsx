"use client";

import { useFormStatus } from "react-dom";

// 押してからサーバーの反映が終わるまで「更新中…」にして二重押しを防ぐ
export default function HandleButton({ done }: { done: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors disabled:opacity-60 ${
        done
          ? "border border-slate-300 text-slate-600 hover:border-slate-500"
          : "bg-emerald-700 text-white hover:bg-emerald-800"
      }`}
    >
      {pending ? "更新中…" : done ? "未対応に戻す" : "対応済みにする"}
    </button>
  );
}
