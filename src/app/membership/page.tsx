import ComingSoon from "@/components/ComingSoon";

// 入会フォームは受付停止中（元のフォームは _archive/page.tsx に保存）。
// 再開手順は src/app/api/membership/route.ts の先頭コメントを参照。
export default function MembershipComingSoon() {
  return (
    <ComingSoon
      eyebrow="NEST – EAGLES Official Fanclub"
      title="NEST"
      message="公式ファンクラブ NEST は、より良い形でお迎えできるようリニューアル準備中です。新規のご入会受付は再開までしばらくお待ちください。"
    />
  );
}
