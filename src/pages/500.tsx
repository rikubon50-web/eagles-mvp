// サーバーエラー時の案内画面。
// App Router の error.tsx は「静的生成（ISR）中のエラー」には使われず、Next 既定の英語の 500 画面が出る
// （例: データベース停止中に、まだキャッシュの無い記事を開いたとき）。その差し替え用。
// layout.tsx の外で描画されるため、スタイルはこのファイル内で完結させている。
import Head from "next/head";

export default function Custom500() {
  return (
    <>
      <Head>
        <title>ページを表示できませんでした｜青山学院大学男子ラクロス部 EAGLES</title>
        <meta name="robots" content="noindex" />
      </Head>
      <main
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          textAlign: "center",
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Noto Sans JP', sans-serif",
          color: "#0f172a",
          background: "#ffffff",
        }}
      >
        <p style={{ fontSize: "32px", fontWeight: 800, letterSpacing: "0.1em", color: "#0f6536", margin: 0 }}>EAGLES</p>
        <h1 style={{ fontSize: "20px", fontWeight: 700, margin: "24px 0 0" }}>ページを表示できませんでした</h1>
        <p style={{ fontSize: "14px", lineHeight: 1.8, color: "#475569", margin: "12px 0 0", maxWidth: "28em" }}>
          一時的にデータを取得できない状態です。少し待ってからもう一度お試しください。
        </p>
        <a
          href="/"
          style={{
            marginTop: "32px",
            padding: "10px 28px",
            borderRadius: "9999px",
            background: "#0f6536",
            color: "#ffffff",
            fontSize: "14px",
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          ホームへ
        </a>
      </main>
    </>
  );
}
