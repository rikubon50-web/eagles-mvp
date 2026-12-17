/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Vercelの画像最適化(Image Optimization)の無料枠超過で /_next/image が402を返す
    // 問題を回避するため最適化を無効化し、画像を元ファイルのまま直接配信する
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.microcms-assets.io', // microCMSの画像配信ドメイン
      },
      {
        protocol: 'https',
        hostname: 'drive.google.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'lh4.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'lh5.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'lh6.googleusercontent.com',
      },
    ],
  },
  reactStrictMode: true,
  poweredByHeader: false,
  // 全ページ共通の安全設定。読み込む画像・動画・埋め込みには影響しない項目だけを入れている
  // （本文に外部の画像や動画が多いので、読み込み元を絞る設定はあえて入れていない）。
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // ファイルの種類を偽装した読み込みを防ぐ
          { key: "X-Content-Type-Options", value: "nosniff" },
          // 他サイトの画面内にこのサイトを埋め込ませない（管理画面の偽装クリック対策）
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
          },
          // 外部サイトへ移動するとき、閲覧していたページのURL全体を渡さない
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // 使っていない端末機能を無効化
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
          },
        ],
      },
    ];
  },
  // /blog は静的キャッシュ、?page / ?q / ?tag 付きだけ動的ページ(/blog/search)で処理する。
  // URLは変わらない（内部転送）。beforeFiles なので静的な /blog より先に評価される。
  async rewrites() {
    const filtered = (key) => ({
      source: "/blog",
      has: [{ type: "query", key }],
      destination: "/blog/search",
    });
    return { beforeFiles: [filtered("page"), filtered("q"), filtered("tag")] };
  },
};

module.exports = nextConfig;