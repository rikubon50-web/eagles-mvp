import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LEGACY_HOSTS, legacyTarget } from "@/lib/legacy-redirects";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const host = (request.headers.get("host") ?? "").toLowerCase();

  // 旧サイト(agulaxmen.com)からの流入を新サイトの対応ページへ301転送
  const isLegacyHost = LEGACY_HOSTS.has(host);
  const target = legacyTarget(pathname, isLegacyHost);
  if (target) {
    return NextResponse.redirect(new URL(target, "https://aoyamaeagles.com"), 301);
  }

  // /admin 以外は認証チェック不要（Supabase呼び出しを避ける）
  if (!pathname.startsWith("/admin")) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isAuthPage = path === "/admin/login" || path === "/admin/signup";
  if (!user && !isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    return NextResponse.redirect(url);
  }
  return response;
}

// 実行対象を絞る。以前は全ページで実行していたため、ボット巡回を含む全アクセスが
// 関数実行としてカウントされ、Vercel無料枠のCPU時間を消費していた（2026-11の停止原因の1つ）。
//   1. /admin 配下（認証チェック）
//   2. 新ドメインに来た旧サイト形式のパス（legacy-redirects.ts のパターンと対応）
//   3. 旧ドメイン(agulaxmen.com)宛ての全パス（has: host で限定）
// ※ matcher は静的解析されるため、変数や関数を使わずリテラルで書くこと
export const config = {
  matcher: [
    "/admin/:path*",
    "/blog/detail/:path*",
    "/news/detail/:path*",
    "/player/:path*",
    "/game/:path*",
    "/schedule/:path*",
    "/team/:path*",
    "/index/:path*",
    "/place/:path*",
    "/album/:path*",
    {
      source: "/((?!_next/|img/|favicon|icon|apple-icon|robots|sitemap|api/).*)",
      has: [{ type: "host", value: "agulaxmen.com" }],
    },
    {
      source: "/((?!_next/|img/|favicon|icon|apple-icon|robots|sitemap|api/).*)",
      has: [{ type: "host", value: "www.agulaxmen.com" }],
    },
  ],
};
