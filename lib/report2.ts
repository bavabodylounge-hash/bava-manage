import { angleNoise, girthNoise, testNoise } from './checks';
import { menuOf, REWARD, type Block } from './menus';

export interface Pt { x: number; y: number }
/** 얼굴을 가린 사진과 AI가 찾은 점. 좌표는 0~1 */
export interface PosePhoto { url: string; ratio: number; pts: Record<string, Pt>; waist?: number; hip?: number; facing?: number }
export type View = 'front' | 'side';
export interface MoveTest { name: string; unit: string; l0?: number; l1?: number; r0?: number; r1?: number }

export interface Report2 {
  menus: { id: string; total?: number; left?: number }[];
  visits?: number;
  photos?: Partial<Record<View, { before?: PosePhoto; now?: PosePhoto }>>;
  tests?: MoveTest[];
  /** 맨몸 스쿼트에서 흔들린 곳. 빈 배열은 '흔들린 곳 없음', 없으면 '확인하지 않음' */
  squat?: { before?: string[]; now?: string[] };
  stage?: number;
  found?: string; reason?: string; changed?: string; next?: string;
  bodyFound?: string; conclusion?: string;
  body?: { area?: string; before?: string; now?: string; girth0?: number; girth1?: number; firmL0?: number; firmL1?: number; firmR0?: number; firmR1?: number; pain0?: number; pain1?: number };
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
  rec?: { id: string; why?: string; state?: string };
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
const josa = (word: string, a: string, b: string) => word + ((word.charCodeAt(word.length - 1) - 44032) % 28 > 0 ? a : b);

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
    if (!before || !now) continue;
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
  const t = (r.tests ?? []).map(x => ({ x, d: Math.max(diff(x.r0, x.r1) ?? 0, diff(x.l0, x.l1) ?? 0) })).filter(t => t.d >= testNoise(t.x.name)).sort((a, b) => b.d - a.d)[0];
  if (t) return `${josa(t.x.name, '이', '가')} ${t.d}${t.x.unit} 늘었어요`;
  const g = diff(r.body?.girth0, r.body?.girth1);
  if (g != null && g <= -girthNoise(r.body?.area)) return `${r.body?.area ?? ''} 둘레가 ${Math.abs(g)}cm 줄었어요`.trim();
  if (filled(r.solo?.skill)) return `혼자서도 ${r.solo!.skill}까지 해냈어요`;
  const heavy = diff(r.circ?.heavy0, r.circ?.heavy1);
  if (heavy != null && heavy < 0) return '몸이 전보다 가볍다고 하셨어요';
  if (r.visits) return `이번 달 ${r.visits}번 함께했어요`;
  return history.filter(h => h.month < month).length ? '이번 달 기록을 전해 드려요' : '첫 기록을 시작했어요';
}
