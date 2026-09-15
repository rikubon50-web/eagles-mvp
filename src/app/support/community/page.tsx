import ComingSoon from "@/components/ComingSoon";

export const metadata = {
  title: "NEST 個人サポーター（準備中）",
  description: "EAGLES 公式ファンクラブ NEST は現在リニューアル準備中です。新しいご案内は近日公開します。",
  alternates: { canonical: "/support/community" },
};

export default function NestComingSoon() {
  return (
    <ComingSoon
      eyebrow="NEST – EAGLES Official Fanclub"
      title="NEST"
      message="公式ファンクラブ NEST は、より良い形でお迎えできるようリニューアル準備中です。新規のご入会受付は再開までしばらくお待ちください。"
    />
  );
}
