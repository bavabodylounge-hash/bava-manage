/** 월말 확인 기준. noise보다 작은 차이는 재면서 생긴 오차로 보고 "거의 같아요"로 보여 준다. */
export interface Check { id: string; name: string; unit: string; noise: number; basis: '연구' | '매장'; for: string; how: string; max?: number }

export const CHECKS: Check[] = [
  { id: 'wall', name: '벽에 등 대고 팔 올리기', unit: '번', noise: 3, basis: '매장', for: '등, 어깨', how: '허리가 벽에서 뜨기 전까지 횟수를 세요.' },
  { id: 'side', name: '옆으로 버티기', unit: '초', noise: 10, basis: '매장', for: '허리, 배 힘', how: '엉덩이가 내려가기 전까지 재요. 힘들면 무릎을 대요.' },
  { id: 'one', name: '한 발 서기', unit: '초', noise: 5, basis: '매장', for: '균형, 골반', how: '눈 뜨고 팔짱을 껴요. 3번 중 가장 좋은 기록, 최대 45초예요.', max: 45 },
  { id: 'heel', name: '한 발로 뒤꿈치 들기', unit: '번', noise: 7, basis: '연구', for: '종아리, 붓는 다리', how: '벽에 손끝만 대고 횟수를 세요.' },
  { id: 'ankle', name: '무릎으로 벽 닿기', unit: 'cm', noise: 2, basis: '연구', for: '발목', how: '뒤꿈치를 붙이고, 엄지발가락과 벽 사이를 재요.' },
  { id: 'chair', name: '의자에서 일어나기 30초', unit: '번', noise: 3, basis: '매장', for: '60세 이상', how: '팔짱을 끼고 횟수를 세요. 선생님이 옆에 서요.' },
];
export const SQUAT = ['무릎이 안으로 모임', '몸통이 많이 숙여짐', '팔이 앞으로 떨어짐', '허리가 많이 꺾임', '발이 돌거나 뒤꿈치가 뜸'];
export const FIRM = ['말랑하고 편하게 눌린다', '조금 단단하지만 금방 풀린다', '단단하고, 풀리는 데 시간이 걸린다', '많이 단단하고, 누르면 움찔한다', '손이 거의 들어가지 않는다'];
export const PAIN_NOISE = 2;
export const ANGLE_NOISE: Record<string, number> = { neck: 5 };
export const angleNoise = (key: string) => ANGLE_NOISE[key] ?? 3;
export const girthNoise = (area = '') => (/허리|배|복부|옆구리/.test(area) ? 2 : 1);
/** 기준표에 없는 동작은 3을 쓴다. */
export const testNoise = (name: string) => CHECKS.find(c => c.name === name)?.noise ?? 3;
