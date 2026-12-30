import type { Pt } from './report2';

/** 월말 비교 확인. 운동 3가지, 바디 2가지. 지난달에 고른 항목이 이번 달에 저절로 뜬다. */
export type CheckId = 'plank' | 'one' | 'wall' | 'neck' | 'cell';
export interface Reading {
  sec?: number; l?: number; r?: number; grade?: number;
  photo?: string; ratio?: number; pts?: Pt[];   // 사진(가로/세로 비율)과 선생님이 짚은 두 점(0~1)
}
export interface CheckItem { id: CheckId; area?: string; before?: Reading; now?: Reading; next?: boolean; showPhoto?: boolean }

export interface Check {
  id: CheckId; team: 'move' | 'body'; name: string; kind: 'sec' | 'sides' | 'angle' | 'grade';
  noise: number; max?: number; up: string; how: string; photo: string; stop: string; points?: [string, string];
}
/** noise보다 작은 차이는 재면서 생긴 오차로 본다. 목과 팔 각도는 연구에서 나온 오차(7.4도, 8.3도)를 올림했다. */
export const CHECKS: Check[] = [
  { id: 'plank', team: 'move', name: '플랭크 버티기', kind: 'sec', noise: 10, up: '더 버텼어요',
    how: '팔꿈치를 어깨 아래에 두고, 엉덩이가 처지거나 솟으면 멈춰요.', photo: '옆에서 머리부터 발끝까지', stop: '허리나 어깨가 아프거나, 임신 중이거나, 혈압이 높으면 하지 않아요.' },
  { id: 'one', team: 'move', name: '한 발로 서기', kind: 'sides', noise: 5, max: 45, up: '더 버텼어요',
    how: '맨발로 눈을 뜨고 팔짱을 껴요. 든 발이 닿거나 팔이 풀리면 멈춰요. 45초가 끝이에요.', photo: '앞에서 머리부터 발끝까지', stop: '넘어질 수 있어요. 벽 옆에서 하고, 선생님이 옆에 서요.' },
  { id: 'wall', team: 'move', name: '벽에 등 대고 팔 올리기', kind: 'angle', noise: 9, up: '더 올라가요',
    how: '등과 허리를 벽에 붙이고, 팔을 앞으로 뻗어 위로 올려요. 허리가 뜨기 직전에 멈춰요.', photo: '옆에서 허리부터 손끝까지', stop: '어깨가 아픈 곳에서 바로 멈춰요.', points: ['어깨', '손목'] },
  { id: 'neck', team: 'body', name: '목 뒤로 젖히기', kind: 'angle', noise: 8, up: '더 젖혀져요',
    how: '의자에 등을 붙이고 앉아, 편한 만큼만 천천히 젖혀요. 손으로 밀지 않아요.', photo: '옆에서 머리와 어깨까지', stop: '어지럽거나, 팔이 저리거나, 목을 다친 적이 있으면 하지 않아요.', points: ['귓구멍', '코끝'] },
  { id: 'cell', team: 'body', name: '셀룰라이트 집어 보기', kind: 'grade', noise: 1, up: '',
    how: '누워서, 서서, 마지막으로 두 손가락으로 가볍게 집어서 봐요. 매번 같은 자리를 봐요.', photo: '집은 곳만 가까이', stop: '멍, 상처, 붉고 뜨거운 곳은 집지 않아요.' },
];
export const GRADES = ['집어도 매끈해요', '집었을 때만 보여요', '서 있어도 보여요', '누워 있어도 보여요'];
export const AREAS = ['허벅지 뒤', '허벅지 바깥', '엉덩이', '배', '팔뚝'];
export const checkOf = (id: CheckId) => CHECKS.find(c => c.id === id)!;
export const titleOf = (i: CheckItem) => (i.id === 'cell' && i.area ? `${i.area} 셀룰라이트` : checkOf(i.id).name);

/** 사진 속 두 점으로 각도를 잰다. 팔은 아래로 내린 때가 0도, 목은 얼굴이 앞을 볼 때가 0도쯤이다. */
export function angleOf(id: CheckId, x?: Reading): number | undefined {
  if (!x?.pts?.[1] || !x.ratio) return undefined;
  const [a, b] = x.pts, w = Math.abs(b.x - a.x) * x.ratio, up = a.y - b.y;
  return Math.round((Math.atan2(id === 'wall' ? w : up, id === 'wall' ? -up : w) * 180) / Math.PI);
}
const values = (id: CheckId, x?: Reading): (number | undefined)[] => {
  const kind = checkOf(id).kind;
  return kind === 'sec' ? [x?.sec] : kind === 'sides' ? [x?.l, x?.r] : kind === 'grade' ? [x?.grade] : [angleOf(id, x)];
};
export const hasValue = (id: CheckId, x?: Reading) => values(id, x).some(v => v != null);

export interface Verdict { tone: 'first' | 'good' | 'same' | 'less'; text: string; score: number }
export function verdict(i: CheckItem): Verdict | null {
  const c = checkOf(i.id);
  if (!hasValue(i.id, i.now)) return null;
  const a = values(i.id, i.before), b = values(i.id, i.now);
  const pairs = b.map((v, k) => ({ side: k ? '오른발' : '왼발', d: v == null || a[k] == null ? null : v - a[k]!, v })).filter(p => p.d != null) as { side: string; d: number; v: number }[];
  if (!pairs.length) return { tone: 'first', text: '첫 기록이에요', score: 0 };
  if (c.kind === 'grade') {
    const d = pairs[0].d;
    return d === 0 ? { tone: 'same', text: '지난달과 같아요', score: 0 } : { tone: d < 0 ? 'good' : 'less', text: d < 0 ? '덜 보여요' : '더 보여요', score: -d };
  }
  const unit = c.kind === 'angle' ? '도' : '초', label = (p: { side: string }) => (c.kind === 'sides' ? `${p.side} ` : '');
  const best = [...pairs].sort((x, y) => Math.abs(y.d) - Math.abs(x.d))[0];
  const down = pairs.find(p => p.d <= -c.noise);
  if (down) return { tone: 'less', text: `${label(down)}${-down.d}${unit} 줄었어요`, score: down.d / c.noise };
  if (best.d >= c.noise) return { tone: 'good', text: `${label(best)}${best.d}${unit} ${c.up}`, score: best.d / c.noise };
  return c.max && pairs.every(p => p.v >= c.max!) ? { tone: 'same', text: `${c.max}초를 모두 채웠어요`, score: 0 } : { tone: 'same', text: '거의 같아요', score: 0 };
}

/** 다음 달에 볼 항목을 켜고 끈다. 새로 켠 항목은 이번 달 목록에도 들어와 첫 기록을 받는다. */
export function toggleNext(items: CheckItem[], id: CheckId): CheckItem[] {
  const old = items.find(i => i.id === id);
  if (!old) return [...items, { id, next: true, ...(id === 'cell' ? { area: AREAS[0] } : {}) }];
  if (old.next && !old.before && !hasValue(id, old.now) && !old.now?.photo) return items.filter(i => i !== old);
  return items.map(i => (i === old ? { ...i, next: !i.next } : i));
}
/** 달이 바뀔 때: 고른 항목만 남고, 이번 기록이 비교할 지난 기록이 된다. */
export const nextMonth = (items: CheckItem[]): CheckItem[] =>
  items.filter(i => i.next).map(({ id, area, before, now }) => ({ id, area, next: true, before: hasValue(id, now) || now?.photo ? now : before }));
/** 비교하려면 이번 달에 꼭 필요한데 비어 있는 항목 */
export const missing = (items: CheckItem[]) => items.filter(i => i.next && !hasValue(i.id, i.now));

export const ANGLE_NOISE: Record<string, number> = { neck: 5 };
export const angleNoise = (key: string) => ANGLE_NOISE[key] ?? 3;
export const girthNoise = (area = '') => (/허리|배|복부|옆구리/.test(area) ? 2 : 1);
