/**
 * 직원 로그인 세션 (서버 전용)
 * Vercel 환경변수: STAFF_PASSWORD(직원), OWNER_PASSWORD(대표)
 * 비밀번호를 바꾸면 기존 로그인은 모두 풀린다.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export type Role = 'staff' | 'owner';
export const SESSION_COOKIE = 'bava_session';
export const SESSION_DAYS = 30;

const sha = (s: string) => createHash('sha256').update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(sha(a), sha(b));

/** 비밀번호가 설정되지 않았으면 null. 이때는 아무도 들어올 수 없다. */
function key(): Buffer | null {
  const { STAFF_PASSWORD: staff, OWNER_PASSWORD: owner } = process.env;
  if (!staff || !owner) return null;
  const serverSecret = process.env.FIREBASE_ADMIN_SDK_JSON || process.env.FIREBASE_PRIVATE_KEY || '';
  return sha(['bava-session-v1', serverSecret, staff, owner].join('\n'));
}

export const loginReady = () => key() !== null;

export function roleForPassword(password: string): Role | null {
  if (!key()) return null;
  const owner = same(password, process.env.OWNER_PASSWORD!);
  const staff = same(password, process.env.STAFF_PASSWORD!);
  return owner ? 'owner' : staff ? 'staff' : null;
}

const sign = (body: string, k: Buffer) => createHmac('sha256', k).update(body).digest('base64url');

export function createToken(role: Role): string {
  const k = key();
  if (!k) throw new Error('login not configured');
  const body = `${role}.${Date.now() + SESSION_DAYS * 864e5}`;
  return `${body}.${sign(body, k)}`;
}

export function readToken(token: string | undefined): Role | null {
  const k = key();
  if (!k || !token) return null;
  const [role, exp, mac, extra] = token.split('.');
  if (extra !== undefined || !mac || (role !== 'staff' && role !== 'owner')) return null;
  if (!same(mac, sign(`${role}.${exp}`, k))) return null;
  return Number(exp) > Date.now() ? role : null;
}
