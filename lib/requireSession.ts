import { NextRequest, NextResponse } from 'next/server';
import { readToken, SESSION_COOKIE, Role } from './session';

export const roleOf = (req: NextRequest): Role | null => readToken(req.cookies.get(SESSION_COOKIE)?.value);

export const loginRequired = () =>
  NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
