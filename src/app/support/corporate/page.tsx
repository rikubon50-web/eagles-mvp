import ComingSoon from "@/components/ComingSoon";

export const metadata = {
  title: "法人スポンサー・ご協賛（準備中）",
  description: "EAGLES の法人向け協賛メニューは現在再設計中です。新しいご案内は近日公開します。",
  alternates: { canonical: "/support/corporate" },
};

export default function CorporateComingSoon() {
  return (
    <ComingSoon
      eyebrow="Corporate Partnership"
      title="PARTNERS"
      message="企業の皆さまとの協賛メニューを、来シーズンに向けて再設計しています。新しいご案内は近日公開します。"
    />
  );
}
