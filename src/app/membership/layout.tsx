import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "NEST 入会（準備中）",
  description: "EAGLES 公式ファンクラブ NEST は現在リニューアル準備中です。新規のご入会受付は再開までお待ちください。",
  alternates: { canonical: "/membership" },
};

export default function MembershipLayout({ children }: { children: React.ReactNode }) {
  return children;
}
