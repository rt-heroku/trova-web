import { NextRequest, NextResponse } from "next/server";

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];
const PUBLIC_PATHS = ["/api/", "/_next/", "/favicon.ico"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip public/static paths
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const sessionToken =
    request.cookies.get("better-auth.session_token")?.value ??
    request.cookies.get("__Secure-better-auth.session_token")?.value;

  const isAuthenticated = !!sessionToken;
  const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));
  const isAdminPage = pathname.startsWith("/admin");

  // Unauthenticated users accessing protected pages → redirect to login
  if (!isAuthenticated && !isAuthPage) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated users accessing auth pages → redirect to home
  if (isAuthenticated && isAuthPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Admin pages: validate session has admin role
  // We check the session in the DB via a lightweight fetch to our own API
  if (isAdminPage && isAuthenticated) {
    try {
      const meUrl = new URL("/api/auth/me", request.url);
      const res = await fetch(meUrl.toString(), {
        headers: { cookie: request.headers.get("cookie") ?? "" },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data?.role !== "ADMIN") {
          return NextResponse.redirect(new URL("/", request.url));
        }
      } else {
        // Session invalid — redirect to login
        const loginUrl = new URL("/login", request.url);
        return NextResponse.redirect(loginUrl);
      }
    } catch {
      // If the check fails, allow through and let the page handle it
      return NextResponse.next();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     * - public files with extensions
     */
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
