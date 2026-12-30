'use client';
import { useState } from 'react';
import { carryOver, monthName, type Body } from '@/lib/report2';
import ReportEditor, { type Draft } from './ReportEditor';

const HISTORY: Body[] = [{ month: '2026-10', weight: 63.4, muscleMass: 21.3, fatMass: 22.8, bodyFat: 36 }, { month: '2026-11', weight: 61.8, muscleMass: 21.4, fatMass: 21.1, bodyFat: 34.1 }];
const START: Draft = { slim: true, cautions: [], body: {}, report: { menus: [], said0: '퇴근할 때면 어깨가 돌처럼 굳어요', goalWeight: 57, checks: [
  { id: 'plank', next: true, before: { sec: 38 } }, { id: 'neck', next: true, before: { ratio: 0.75, pts: [{ x: 0.4, y: 0.6 }, { x: 0.6, y: 0.4825 }] } }] } };
const add = (ym: string) => { const [y, m] = ym.split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; };

/** 가짜 회원으로 연습하는 화면. 어디에도 저장하지 않는다. */
export default function ReportPractice({ camera, poseBase }: { camera?: boolean; poseBase?: string }) {
  const [s, setS] = useState({ month: '2026-12', history: HISTORY, start: START });
  const next = (d: Draft) => { setS({ month: add(s.month), history: [...s.history, { month: s.month, ...d.body }], start: { ...d, body: {}, report: carryOver(d.report) } }); window.scrollTo(0, 0); };
  return <div className="rv ed-practice"><header><h1>연습 회원 한가람님 {monthName(s.month)} 리포트</h1><p>연습용이라 사진과 기록이 저장되지 않아요. 마음껏 눌러 보세요.</p></header>
    <ReportEditor key={s.month} name="한가람" month={s.month} history={s.history} initial={s.start} height={162} camera={camera} poseBase={poseBase} onSave={async () => '#practice'}
      after={d => <div className="ed-again"><p>연습이라 실제 주소는 만들어지지 않았어요.</p><button type="button" className="rv-btn" onClick={() => next(d)}>한 달 뒤로 넘겨 보기</button></div>} /></div>;
}
