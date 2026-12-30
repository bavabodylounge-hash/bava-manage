import { NextRequest, NextResponse } from 'next/server';
import { loginRequired, roleOf } from '@/lib/requireSession';

/** 등록 없이 열리는 주소: 안내 화면, 기기 등록 화면, 고객이 받는 리포트, 카톡에 뜨는 그림 */
const PUBLIC = [/^\/login$/, /^\/enter$/, /^\/api\/login$/, /^\/share\/[^/]+$/, /^\/api\/share\/[^/]+$/, /^\/og\/[a-z]+\.jpg$/];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some(p => p.test(pathname)) || roleOf(req)) return NextResponse.next();
  if (pathname.startsWith('/api/')) return loginRequired();
  return NextResponse.redirect(new URL('/login', req.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
