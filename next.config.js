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