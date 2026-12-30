import { NextRequest, NextResponse } from 'next/server';
import { loginRequired, roleOf } from '@/lib/requireSession';

/** 로그인 없이 열리는 주소: 로그인 화면과 고객이 받는 리포트뿐 */
const PUBLIC = [/^\/login$/, /^\/api\/login$/, /^\/share\/[^/]+$/, /^\/api\/share\/[^/]+$/];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some(p => p.test(pathname)) || roleOf(req)) return NextResponse.next();
  if (pathname.startsWith('/api/')) return loginRequired();
  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
