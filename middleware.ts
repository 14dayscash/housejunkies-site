import { NextResponse, type NextRequest } from "next/server";

// Sends /HJ-probate (any capitalization) to /hj-probate. The exact string
// check means /hj-probate itself is never redirected, so it cannot loop.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname !== "/hj-probate" && pathname.toLowerCase() === "/hj-probate") {
    const url = req.nextUrl.clone();
    url.pathname = "/hj-probate";
    return NextResponse.redirect(url, 307);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/HJ-probate", "/HJ-Probate", "/Hj-probate", "/hj-Probate", "/HJ-PROBATE"],
};
