import type { MonthlyReport, ReportProgram } from '@/types';
import { PROGRAM_LABELS } from '@/types';
import { angleNoise, girthNoise, hasValue, nextMonth, titleOf, verdict, type CheckItem } from './checks';
import { menuOf, REWARD, type Block } from './menus';

export interface Pt { x: number; y: number }
/** 얼굴을 가린 사진과 AI가 찾은 점. 좌표는 0~1 */
export interface PosePhoto { url: string; ratio: number; pts: Record<string, Pt>; waist?: number; hip?: number; facing?: number }
export type View = 'front' | 'side';

export interface Report2 {
  menus: { id: string; total?: number; left?: number }[];
  visits?: number;
  photos?: Partial<Record<View, { before?: PosePhoto; now?: PosePhoto }>>;
  checks?: CheckItem[];
  stage?: number;
  found?: string; reason?: string; changed?: string; next?: string;
  bodyFound?: string; conclusion?: string;
  body?: { area?: string; before?: string; now?: string; girth0?: number; girth1?: number; firmL0?: number; firmL1?: number; firmR0?: number; firmR1?: number };
  circ?: { cares?: string[]; heavy0?: number; heavy1?: number; fresh0?: number; fresh1?: number; said?: string };
  scalp?: { said?: string; tight0?: number; tight1?: number };
  solo?: { count?: number; skill?: string };
  comfort?: string;
  prepost?: number;
  said0?: string; said1?: string; wish?: string;
  goalWeight?: number;
  mission?: string;
  coach?: string; nextDate?: string;
  /** state: 직원이 직접 적은 지금 상태. 없으면 이유에 맞는 기본 문장을 쓴다. */
  rec?: { id: string; why?: string; state?: string; price?: string };
  /** '지금 쉬면' 뒤에 나오는 말 */
  rest?: string;
  openUntil?: string;
}

export interface Body { month: string; weight?: number; bodyFat?: number; muscleMass?: number; fatMass?: number; visceral?: number; bmr?: number }
export const METRICS: { key: keyof Omit<Body, 'month'>; name: string; unit: string }[] = [
  { key: 'weight', name: '몸무게', unit: 'kg' },
  { key: 'muscleMass', name: '골격근량', unit: 'kg' },
  { key: 'fatMass', name: '체지방량', unit: 'kg' },
  { key: 'bodyFat', name: '체지방률', unit: '%' },
  { key: 'visceral', name: '내장지방', unit: '단계' },
  { key: 'bmr', name: '기초대사량', unit: 'kcal' },
];

export const r1 = (n: number) => Math.round(n * 10) / 10;
export const filled = (s?: string) => !!s?.trim();
export const monthName = (ym: string) => `${Number(ym.slice(5))}월`;
export const blocksOf = (r: Report2) => new Set<Block>(r.menus.flatMap(m => menuOf(m.id)?.blocks ?? []));
export const diff = (a?: number, b?: number) => (a == null || b == null ? null : r1(b - a));

/* ── 자세 비교 ── */
const deg = (y: number, x: number) => (Math.atan2(y, x) * 180) / Math.PI;
export interface Change { key: string; name: string; before: string; now: string; text: string; tone: 'good' | 'same' | 'more'; score: number; plain?: string }

function measure(view: View, p: PosePhoto): Record<string, number | undefined> {
  const at = (k: string) => ({ x: (p.pts[k]?.x ?? 0) * p.ratio, y: p.pts[k]?.y ?? 0 });
  if (view === 'front') {
    const tilt = (a: string, b: string) => deg(at(b).y - at(a).y, Math.abs(at(b).x - at(a).x));
    const mid = (a: string, b: string) => ({ x: (at(a).x + at(b).x) / 2, y: (at(a).y + at(b).y) / 2 });
    const s = mid('sR', 'sL'), h = mid('hR', 'hL');
    return { shoulder: tilt('sR', 'sL'), pelvis: tilt('hR', 'hL'), head: tilt('eR', 'eL'), lean: deg(s.x - h.x, h.y - s.y), waist: p.waist, hip: p.hip };
  }
  const f = p.facing ?? -1;
  return { neck: deg((at('e').x - at('s').x) * f, at('s').y - at('e').y), trunk: deg((at('s').x - at('h').x) * f, at('h').y - at('s').y), depth: p.waist };
}
const ANGLES: Record<View, [string, string, string][]> = {
  front: [['shoulder', '어깨 높이 차이', '어깨 높이가'], ['pelvis', '골반 높이 차이', '골반 높이가'], ['head', '머리 기울어짐', '기운 머리가'], ['lean', '몸통이 한쪽으로 쏠림', '쏠린 몸통이']],
  side: [['neck', '목이 앞으로 나온 정도', '앞으로 나온 목이'], ['trunk', '몸통이 앞뒤로 기운 정도', '기운 몸통이']],
};
const WIDTHS: Record<View, [string, string][]> = { front: [['waist', '허리 폭'], ['hip', '엉덩이 폭']], side: [['depth', '옆에서 본 허리 두께']] };

/** 기준(lib/checks)보다 작은 각도와 3%보다 작은 폭 차이는 사진 오차로 본다. */
export function poseChanges(r: Report2): Change[] {
  const out: Change[] = [];
  for (const view of ['front', 'side'] as View[]) {
    const { before, now } = r.photos?.[view] ?? {};
    if (!before || !now || !Object.keys(before.pts).length || !Object.keys(now.pts).length) continue;
    const a = measure(view, before), b = measure(view, now);
    for (const [key, name, plain] of ANGLES[view]) {
      const x = r1(Math.abs(a[key]!)), y = r1(Math.abs(b[key]!)), d = r1(y - x), same = Math.abs(d) < angleNoise(key);
      out.push({ key, name, plain, before: `${x}도`, now: `${y}도`, tone: same ? 'same' : d < 0 ? 'good' : 'more', score: same ? 0 : -d,
        text: same ? '거의 같아요' : `${Math.abs(d)}도 ${d < 0 ? '좋아졌어요' : '커졌어요'}` });
    }
    for (const [key, name] of WIDTHS[view]) {
      if (!a[key] || !b[key]) continue;
      const d = (b[key]! / a[key]! - 1) * 100, same = Math.abs(d) < 3, q = Math.abs(d).toFixed(1);
      out.push({ key, name, before: '기준', now: same ? '비슷함' : `${d < 0 ? '-' : '+'}${q}%`, tone: same ? 'same' : 'good', score: 0,
        text: same ? '거의 같아요' : `${q}% ${d < 0 ? '좁아졌어요' : '넓어졌어요'}` });
    }
  }
  return out;
}

/* ── 인바디 ── */
/** 지금 달을 뺀 가장 최근 기록과 맨 처음 기록 */
export function bodyRows(history: Body[], month: string) {
  const sorted = history.filter(h => h.month <= month).sort((a, b) => a.month.localeCompare(b.month));
  const now = sorted.find(h => h.month === month);
  const past = sorted.filter(h => h.month < month);
  return METRICS.flatMap(m => {
    const v = now?.[m.key];
    if (v == null) return [];
    const has = past.filter(h => h[m.key] != null);
    const prev = has.at(-1)?.[m.key], first = has.length > 1 ? has[0][m.key] : undefined;
    return [{ ...m, now: v, prev, first, d: diff(prev, v) }];
  });
}
export function bodyTitle(rows: ReturnType<typeof bodyRows>): string {
  const d = Object.fromEntries(rows.map(r => [r.key, r.d])) as Record<string, number | null>;
  const w = d.weight, m = d.muscleMass, f = d.bodyFat;
  const abs = (n: number) => Math.abs(n);
  if (rows.every(r => r.d == null)) return '첫 인바디 기록이에요';
  if (w != null && w <= -0.3) {
    if (m == null) return `몸무게가 ${abs(w)}kg 줄었어요`;
    return m >= -0.2 ? `몸무게는 ${abs(w)}kg 줄고, 근육은 지켰어요` : `몸무게가 ${abs(w)}kg 줄었고, 근육도 ${abs(m)}kg 줄었어요`;
  }
  if (m != null && m >= 0.2) return w != null && w >= 0.3 ? `몸무게가 ${w}kg 늘었고, 근육도 ${m}kg 늘었어요` : `근육이 ${m}kg 늘었어요`;
  if (f != null && f <= -0.5) return `체지방률이 ${abs(f)}%p 줄었어요`;
  if (w != null && w >= 0.3) return `몸무게가 ${w}kg 늘었어요. 다음 달 계획을 조정할게요`;
  return '지난번과 비슷하게 지켰어요';
}
export function goalOf(r: Report2, history: Body[], month: string) {
  const list = history.filter(h => h.weight != null && h.month <= month).sort((a, b) => a.month.localeCompare(b.month));
  const start = list[0]?.weight, now = list.find(h => h.month === month)?.weight, goal = r.goalWeight;
  if (!goal || start == null || now == null || start === goal) return null;
  const pct = Math.max(0, Math.min(100, ((start - now) / (start - goal)) * 100));
  const pass = r.menus.find(m => m.id === 'allpass');
  return { left: r1(Math.abs(now - goal)), goal, pct, done: pct >= 100, first: list.length === 1, reward: pass?.total ? REWARD[pass.total] : undefined };
}

/* ── 제목 ── */
export function headline(r: Report2, history: Body[], month: string): string {
  const blocks = blocksOf(r);
  const best = poseChanges(r).filter(c => c.tone === 'good' && c.plain).sort((a, b) => b.score - a.score)[0];
  if (blocks.has('move') && best) return `${best.plain} ${best.before === best.now ? '' : best.text.split(' ')[0]} ${best.key === 'neck' ? '들어갔어요' : '반듯해졌어요'}`;
  const rows = bodyRows(history, month);
  const w = rows.find(x => x.key === 'weight')?.d, m = rows.find(x => x.key === 'muscleMass')?.d;
  if ((w != null && w <= -0.3) || (m != null && m >= 0.2)) return bodyTitle(rows);
  const c = (r.checks ?? []).map(i => ({ i, v: verdict(i) })).filter(x => x.i.id !== 'cell' && x.v?.tone === 'good').sort((a, b) => b.v!.score - a.v!.score)[0];
  if (c) return `${titleOf(c.i)}, ${c.v!.text}`;
  const g = diff(r.body?.girth0, r.body?.girth1);
  if (g != null && g <= -girthNoise(r.body?.area)) return `${r.body?.area ?? ''} 둘레가 ${Math.abs(g)}cm 줄었어요`.trim();
  if (filled(r.solo?.skill)) return `혼자서도 ${r.solo!.skill}까지 해냈어요`;
  const heavy = diff(r.circ?.heavy0, r.circ?.heavy1);
  if (heavy != null && heavy < 0) return '몸이 전보다 가볍다고 하셨어요';
  if (r.visits) return `이번 달 ${r.visits}번 함께했어요`;
  return history.filter(h => h.month < month).length ? '이번 달 기록을 전해 드려요' : '첫 기록을 시작했어요';
}

/* ── 저장과 이어 쓰기 ── */
/** 지난 리포트에서 이번 달로 이어지는 것만 옮긴다. 지난달의 '지금'이 이번 달의 '전'이 된다. */
export function carryOver(p?: Report2): Report2 {
  if (!p) return { menus: [] };
  const photos = Object.fromEntries(Object.entries(p.photos ?? {}).map(([v, x]) => [v, { before: x?.now ?? x?.before }]));
  return {
    menus: p.menus, photos, checks: nextMonth(p.checks ?? []), stage: p.stage, wish: p.wish, goalWeight: p.goalWeight, coach: p.coach, prepost: p.prepost,
    said0: p.said1 || p.said0,
    body: { area: p.body?.area, before: p.body?.now ?? p.body?.before },
    circ: { heavy0: p.circ?.heavy1 ?? p.circ?.heavy0, fresh0: p.circ?.fresh1 ?? p.circ?.fresh0 },
    scalp: { tight0: p.scalp?.tight1 ?? p.scalp?.tight0 },
  };
}
/** 예전 양식의 사진을 새 양식의 '전'과 '지금' 칸으로 옮긴다. 예전 리포트는 읽기만 한다. ratio 0은 '아직 열어 보지 않은 사진'이다. */
export function oldPhotos(reports: Partial<MonthlyReport>[], month: string): Pick<Report2, 'photos' | 'body'> {
  const old = reports.filter(r => !r.v2 && r.reportMonth && r.reportMonth <= month).sort((a, b) => b.reportMonth!.localeCompare(a.reportMonth!));
  const find = (type: ReportProgram['programType'], shot: 'Front' | 'Side') => {
    let before: string | undefined, now: string | undefined;
    for (const r of old) for (const p of r.programs ?? []) {
      if (p.programType !== type) continue;
      const a = p[`after${shot}Url`], b = p[`before${shot}Url`];
      if (r.reportMonth === month) { now ??= a || undefined; before ??= b || undefined; } else before ??= a || b || undefined;
    }
    return { before, now };
  };
  const pose = (url?: string) => (url ? { url, ratio: 0, pts: {} } : undefined);
  const side = find('pilatesPt', 'Side'), front = find('pilatesPt', 'Front');
  return { photos: { side: { before: pose(side.before), now: pose(side.now) }, front: { before: pose(front.before), now: pose(front.now) } }, body: find('bodyManage', 'Front') };
}
const shots = (r: Report2) => Object.values(r.photos ?? {}).flatMap(v => [v?.before, v?.now]);
export const unopened = (r: Report2) => shots(r).some(p => p && !p.ratio);
/** 아직 열어 보지 않은 사진을 뺀 리포트 */
export const opened = (r: Report2): Report2 => !unopened(r) ? r : ({ ...r, photos: Object.fromEntries(Object.entries(r.photos ?? {}).map(([k, v]) => [k, { before: v?.before?.ratio ? v.before : undefined, now: v?.now?.ratio ? v.now : undefined }])) });
/** 한 달에 리포트가 둘이면 새 양식의 값을 쓴다. */
export function bodiesOf(reports: Partial<MonthlyReport>[]): Body[] {
  const months = new Map<string, Body>();
  for (const r of [...reports].sort((a, b) => Number(!!a.v2) - Number(!!b.v2))) {
    if (!r.reportMonth) continue;
    const { weight, bodyFat, muscleMass, fatMass, visceral, bmr } = r;
    months.set(r.reportMonth, { month: r.reportMonth, weight, bodyFat, muscleMass, fatMass, visceral, bmr });
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}
/** 홈의 재등록 알림이 쓰는 예전 분류 */
export const programsOf = (r: Report2): ReportProgram[] => r.menus.flatMap(m => {
  const type = menuOf(m.id)?.type;
  return type ? [{ programType: type, programLabel: menuOf(m.id)!.name || PROGRAM_LABELS[type], currentSession: m.total != null && m.left != null ? Math.max(0, m.total - m.left) : undefined, remainingSessions: m.left }] : [];
});
/** 고객 주소로 나가기 전에, 고객이 허락하지 않은 확인 사진을 뺀다. */
export const forCustomer = (r: Report2): Report2 => ({
  ...r, checks: r.checks?.filter(i => hasValue(i.id, i.now) || i.next).map(i => i.showPhoto ? i : { ...i, before: i.before && { ...i.before, photo: undefined }, now: i.now && { ...i.now, photo: undefined } }),
});
/** 이용한 관리 말고 고객에게 보여 줄 것이 하나라도 있는가 */
export const hasContent = (r: Report2, body: Omit<Body, 'month'>) =>
  Object.values(body).some(v => v != null) || Object.values(r.photos ?? {}).some(v => v?.now) || (r.checks ?? []).some(i => hasValue(i.id, i.now)) ||
  [r.found, r.reason, r.changed, r.bodyFound, r.next, r.mission, r.comfort, r.said1, r.circ?.said, r.scalp?.said, r.solo?.skill].some(filled) || !!r.body?.now || !!r.circ?.cares?.length;
