import { NextRequest, NextResponse } from 'next/server';
import { readToken, SESSION_COOKIE, Role } from './session';

export const roleOf = (req: NextRequest): Role | null => readToken(req.cookies.get(SESSION_COOKIE)?.value);

export const loginRequired = () =>
  NextResponse.json({ error: '직원 링크로 들어와 주세요.' }, { status: 401 });
