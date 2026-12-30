import type { ProgramType } from '@/types';

/** 리포트에 열리는 칸. 메뉴 하나는 칸 여러 개로 이루어진다. */
export type Block = 'move' | 'body' | 'circ' | 'scalp' | 'solo' | 'comfort' | 'prepost';

export interface Menu {
  id: string;
  name: string;
  blocks: Block[];
  type: ProgramType;          // 예전 화면(재등록 알림 등)과 맞추는 분류
  heat?: boolean;             // 임신 중이거나 심박조율기를 쓰면 받을 수 없는 관리가 들어 있다
  hidden?: boolean;           // 고객 화면에 이름을 내지 않는다
  what?: string;              // 추천할 때 보여 줄 소개 (2027 상담메뉴 기준)
  trial?: boolean;            // 1회만 받아 볼 수 있다
  why?: { id: string; label: string; state: string; good: string }[];
}

export const MENUS: Menu[] = [
  { id: 'allpass', name: '올패스 100분', blocks: ['move', 'body', 'circ'], type: 'pilatesPt', heat: true, trial: true,
    what: '운동 30분, 부위별 바디관리 40분, 순환디톡스 30분을 한 번 방문으로 끝내요.',
    why: [
      { id: 'all', label: '운동과 풀기가 모두 필요함', state: '운동도 필요하고, 단단한 곳을 풀어 주는 시간도 필요해요.', good: '따로 다니지 않아도 한 번 방문에 운동하고, 풀고, 쉬고 갈 수 있어요.' },
      { id: 'time', label: '여러 번 오기 어려움', state: '자주 오시기 어려운 달이 많았어요.', good: '한 번 오실 때 필요한 것을 모두 받고 가실 수 있어요.' },
    ] },
  { id: 'excirc', name: '운동+순환 60분', blocks: ['move', 'circ'], type: 'pilatesPt', heat: true,
    what: '1:1 필라테스·PT 30분으로 움직이고, 돔테라피 30분으로 따뜻하게 마무리해요.',
    why: [{ id: 'habit', label: '운동 습관이 필요함', state: '관리는 잘 받고 계시지만 스스로 움직이는 시간이 적어요.', good: '30분이라 부담이 적고, 쉬는 시간까지 이어져서 습관을 만들기 좋아요.' }] },
  { id: 'booster', name: '부스터 60분', blocks: ['circ'], type: 'circulation', heat: true, trial: true,
    what: '돔 안에 누워 쉬는 돔테라피 30분과 따뜻한 물속에서 받는 EMS스파 30분이에요.',
    why: [{ id: 'tired', label: '운동할 힘이 없는 날이 많음', state: '운동할 힘이 없다고 하신 날이 있었어요.', good: '힘든 날에도 쉬면서 관리를 이어 갈 수 있어서, 흐름이 끊기지 않아요.' }] },
  { id: 'bodycirc', name: '바디관리+순환 90분', blocks: ['body', 'circ'], type: 'bodyManage', heat: true, trial: true,
    what: '원하는 부위 바디관리 60분에 돔테라피나 EMS스파 30분을 이어서 받아요.',
    why: [{ id: 'both', label: '단단하고 무거움', state: '단단한 곳도 있고, 몸이 무겁다고도 하셨어요.', good: '한 곳을 충분히 풀고 나서 쉬는 시간까지 이어져요.' }] },
  { id: 'body60', name: '전문 바디관리 60분', blocks: ['body'], type: 'bodyManage', trial: true,
    what: '기기와 손 관리를 함께 하고, 압은 취향에 맞춰요.',
    why: [
      { id: 'tight', label: '한 부위가 유난히 단단함', state: '유난히 단단한 곳이 있어서 움직임이 막혀요.', good: '필요한 한 곳에만 60분을 쓸 수 있어요. 지금 하는 운동을 제대로 하려고 권하는 거예요.' },
      { id: 'diff', label: '좌우 차이가 큼', state: '왼쪽과 오른쪽의 단단한 정도가 달라요.', good: '한쪽에 시간을 더 써서 양쪽을 맞춰 갈 수 있어요.' },
      { id: 'line', label: '원하는 라인이 뚜렷함', state: '바꾸고 싶은 부위를 분명하게 말씀해 주셨어요.', good: '원하는 곳에 온전히 집중할 수 있어요.' },
    ] },
  { id: 'pt50', name: '1:1 필라테스·PT 50분', blocks: ['move'], type: 'pilatesPt', trial: true,
    what: '기구 필라테스와 PT를 그날 몸 상태에 맞춰 섞어서 해요.',
    why: [{ id: 'more', label: '운동 시간이 모자람', state: '30분으로는 확인할 동작을 다 하지 못했어요.', good: '자세를 잡는 시간과 힘을 기르는 시간을 모두 가질 수 있어요.' }] },
  { id: 'pt30', name: '1:1 필라테스·PT 30분', blocks: ['move'], type: 'pilatesPt',
    what: '선생님과 1:1로 짧게 자주 하는 운동이에요.',
    why: [{ id: 'use', label: '풀어 둔 몸을 써야 함', state: '관리로 많이 풀렸지만, 그 상태를 지킬 힘이 필요해요.', good: '풀어 둔 몸을 내 힘으로 쓰는 연습을 짧게 할 수 있어요.' }] },
  { id: 'secret', name: '쉬크릿 테라피', blocks: ['comfort'], type: 'circulation', hidden: true },
  { id: 'prepost', name: '프리·포스트 케어', blocks: ['prepost', 'body', 'circ'], type: 'bodyManage', heat: true, hidden: true },
  { id: 'dome', name: '돔테라피 45분', blocks: ['circ'], type: 'circulation', heat: true, trial: true,
    what: '돔 안에 누워 땀을 내는 온열 관리예요.',
    why: [{ id: 'rest', label: '운동 뒤 많이 지침', state: '운동하고 나면 많이 지친다고 하셨어요.', good: '누워서 쉬는 시간을 따로 만들어, 다음 운동을 덜 지친 상태로 시작할 수 있어요.' }] },
  { id: 'ems', name: 'EMS스파 30분', blocks: ['circ'], type: 'circulation', heat: true, trial: true,
    what: '물속에서 미세한 전류로 근육을 자극하는 1인 스파예요.',
    why: [{ id: 'water', label: '움직이기 부담스러움', state: '몸을 많이 움직이는 것이 부담스러운 때예요.', good: '물속에 앉아서 받기 때문에 몸에 부담이 적어요.' }] },
  { id: 'stone', name: '면역공방 45분', blocks: ['circ'], type: 'circulation', trial: true,
    what: '따뜻한 돌바닥에 누워 쉬는 건식 온열 공간이에요.',
    why: [{ id: 'warm', label: '조용히 쉬는 시간이 필요함', state: '쉴 시간이 없다고 자주 말씀하셨어요.', good: '아무것도 하지 않고 따뜻하게 누워 쉴 수 있어요.' }] },
  { id: 'head', name: '헤드스파 70분', blocks: ['scalp'], type: 'headSpa', trial: true,
    what: '두피부터 목, 어깨까지 쉬게 하는 1:1 관리예요.',
    why: [{ id: 'neck', label: '목과 어깨가 자주 뭉침', state: '목과 어깨가 자주 뭉친다고 하셨어요.', good: '운동으로 쓰는 곳과 다른, 두피와 목까지 이어서 쉴 수 있어요.' }] },
  { id: 'solo', name: '무인필라테스 40분', blocks: ['solo'], type: 'pilatesPt', trial: true,
    what: '혼자 쓰는 방에서 영상으로 하는 운동과 명상이에요.',
    why: [{ id: 'alone', label: '혼자 이어 갈 연습이 필요함', state: '배운 동작을 혼자서도 해 볼 때가 되었어요.', good: '남의 눈을 신경 쓰지 않고 내 속도로 이어 갈 수 있어요.' }] },
];

export const menuOf = (id: string) => MENUS.find(m => m.id === id);
export const RECOMMENDABLE = MENUS.filter(m => m.why);
/** 올패스 횟수별 목표 달성 적립 (만원) */
export const REWARD: Record<number, number> = { 16: 20, 24: 20, 32: 50 };
