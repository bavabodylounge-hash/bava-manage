'use client';
import { useState } from 'react';
import { nextMonth, type CheckItem } from '@/lib/checks';
import { monthName } from '@/lib/report2';
import CheckPanel from './CheckPanel';
import ReportView from './ReportView';

const START: CheckItem[] = [
  { id: 'plank', next: true, before: { sec: 38 } },
  { id: 'neck', next: true, before: { ratio: 0.75, pts: [{ x: 0.4, y: 0.6 }, { x: 0.6, y: 0.4825 }] } },
];
const add = (ym: string) => { const [y, m] = ym.split('-').map(Number); return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; };

/** 가짜 회원으로 연습하는 화면. 어디에도 저장하지 않는다. */
export default function CheckPractice({ camera = true }: { camera?: boolean }) {
  const [month, setMonth] = useState('2026-12'), [items, setItems] = useState(START), [tab, setTab] = useState<'staff' | 'customer'>('staff');
  const go = (t: typeof tab) => { setTab(t); window.scrollTo(0, 0); };
  return <div className="ck-try">
    <header className="rv ck"><p><b>연습 회원 한가람님</b> {monthName(month)} 확인</p><p>여기서 넣은 사진과 기록은 저장되지 않아요. 화면을 닫으면 사라져요.</p>
      <nav className="ck-chips"><button type="button" aria-pressed={tab === 'staff'} onClick={() => go('staff')}>직원이 쓰는 화면</button><button type="button" aria-pressed={tab === 'customer'} onClick={() => go('customer')}>고객이 보는 화면</button></nav></header>
    {tab === 'staff' ? <CheckPanel key={month} items={items} camera={camera} onChange={setItems} /> : <ReportView report={{ menus: [{ id: 'allpass' }], checks: items }} name="한가람" month={month} history={[]} sample />}
    <footer className="rv ck"><p>고른 것이 다음 달에 저절로 뜨는지 확인해 보세요.</p><button type="button" className="rv-btn" onClick={() => { setItems(nextMonth(items)); setMonth(add(month)); go('staff'); }}>한 달 뒤로 넘겨 보기</button></footer>
  </div>;
}
