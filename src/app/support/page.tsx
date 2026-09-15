import ComingSoon from "@/components/ComingSoon";

export const metadata = {
  title: "サポート・ご支援（準備中）",
  description: "青山学院大学男子ラクロス部 EAGLES のサポート制度は現在再設計中です。新しいご案内は近日公開します。",
  alternates: { canonical: "/support" },
};

export default function SupportTop() {
  return (
    <ComingSoon
      eyebrow="Support"
      title="SUPPORT"
      message="2026シーズンの終了に伴い、ファンクラブ・サポート制度を再設計しています。新しいご案内は近日公開します。たくさんのお問い合わせをありがとうございます。"
    />
  );
}
