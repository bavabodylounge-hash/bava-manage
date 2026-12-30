/**
 * 직원 기기 등록 세션 (서버 전용)
 * 직원 링크나 대표 링크를 한 번 열면 그 기기에 1년짜리 쿠키가 남는다.
 */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { ACCESS_KEY_HASHES } from './accessKeys';

export type Role = keyof typeof ACCESS_KEY_HASHES;
export const SESSION_COOKIE = 'bava_session';
export const SESSION_DAYS = 365;

const ROLES = Object.keys(ACCESS_KEY_HASHES) as Role[];
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));

/** 서버에만 있는 비밀값. 없으면 아무도 들어올 수 없다. */
const serverSecret = () => process.env.FIREBASE_ADMIN_SDK_JSON || process.env.FIREBASE_PRIVATE_KEY || '';
export const sessionReady = () => serverSecret().length > 0;

const sign = (role: Role, exp: string) =>
  createHmac('sha256', sha(`bava-session-v2\n${ACCESS_KEY_HASHES[role]}\n${serverSecret()}`)).update(`${role}.${exp}`).digest('base64url');

export const roleForKey = (key: string): Role | null =>
  ROLES.find(role => same(sha(key), ACCESS_KEY_HASHES[role])) ?? null;

export function createToken(role: Role): string {
  if (!sessionReady()) throw new Error('server secret missing');
  const exp = String(Date.now() + SESSION_DAYS * 864e5);
  return `${role}.${exp}.${sign(role, exp)}`;
}

export function readToken(token: string | undefined): Role | null {
  if (!token || !sessionReady()) return null;
  const parts = token.split('.');
  const role = ROLES.find(r => r === parts[0]);
  if (parts.length !== 3 || !role || !same(parts[2], sign(role, parts[1]))) return null;
  return Number(parts[1]) > Date.now() ? role : null;
}
