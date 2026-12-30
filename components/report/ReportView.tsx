'use client';
import { useState, type ReactNode } from 'react';
import { girthNoise, PAIN_NOISE, testNoise } from '@/lib/checks';
import { menuOf } from '@/lib/menus';
import { blocksOf, bodyRows, bodyTitle, diff, filled, goalOf, headline, monthName, poseChanges, type Body, type MoveTest, type PosePhoto, type Report2, type View } from '@/lib/report2';
import './report.css';

const STAGES = [
  { name: '깨우기', text: '안 쓰던 근육을 찾아 쓰기' },
  { name: '버티기', text: '양쪽이 똑같이 오래 버티기' },
  { name: '생활에서 쓰기', text: '계단과 앉기에서 저절로 쓰기' },
];
type Tone = 'deep' | 'rec' | 'raw';
/** 기준보다 작은 차이를 좋아졌다고 쓰지 않는다. */
const testText = (t: MoveTest) => {
  const min = testNoise(t.name), ds = [diff(t.l0, t.l1), diff(t.r0, t.r1)].filter((d): d is number => d != null);
  if (!ds.length) return null;
  if (ds.every(d => Math.abs(d) < min)) return `${min}${t.unit}보다 작은 차이라 거의 같다고 봐요.`;
  if (ds.some(d => d <= -min)) return '이번 달은 줄어든 쪽이 있어서 다음 시간에 다시 확인할게요.';
  return `달라졌다고 보는 기준인 ${min}${t.unit} 이상의 변화예요.`;
};
const squatText = (a: string[] | undefined, b: string[]) => {
  const rest = b.length ? ` 남은 곳: ${b.join(', ')}` : '';
  if (!a) return b.length ? `흔들린 곳이 ${b.length}곳 있어요.${rest}` : '흔들린 곳 없이 해냈어요.';
  if (b.length < a.length) return b.length ? `흔들린 곳이 ${a.length}곳에서 ${b.length}곳으로 줄었어요.${rest}` : `흔들리던 ${a.length}곳을 모두 바로잡았어요.`;
  if (b.length > a.length) return `흔들린 곳이 ${a.length}곳에서 ${b.length}곳으로 늘었어요.${rest}`;
  return b.length ? `지난번과 같은 ${b.length}곳이에요.${rest}` : '이번 달에도 흔들린 곳 없이 해냈어요.';
};
const day = (s: string) => { const [, m, d] = s.split('-').map(Number); return `${m}월 ${d}일`; };

function Photo({ photo, view, label, now }: { photo: PosePhoto; view: View; label: string; now?: boolean }) {
  const w = photo.ratio * 1000, p = Object.fromEntries(Object.entries(photo.pts).map(([k, v]) => [k, { x: v.x * w, y: v.y * 1000 }]));
  const line = (a: string, b: string) => {
    const dx = (p[b].x - p[a].x) * 0.25, dy = (p[b].y - p[a].y) * 0.25;
    return <path key={a + b} d={`M${p[a].x - dx} ${p[a].y - dy}L${p[b].x + dx} ${p[b].y + dy}`} />;
  };
  return (
    <figure className={now ? 'rv-shot now' : 'rv-shot'}>
      <svg viewBox={`0 0 ${w} 1000`} role="img" aria-label={`${label} ${view === 'front' ? '앞' : '옆'}모습`}>
        <image href={photo.url} width={w} height={1000} />
        <g className="rv-line">
          {view === 'front' ? [line('eR', 'eL'), line('sR', 'sL'), line('hR', 'hL')]
            : <><path d={`M${p.e.x} ${p.e.y}L${p.s.x} ${p.s.y}L${p.h.x} ${p.h.y}`} /><path className="guide" d={`M${p.s.x} 20V980`} /></>}
        </g>
        {Object.entries(p).map(([k, q]) => <circle key={k} cx={q.x} cy={q.y} r={7} className="rv-dot" />)}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

const Bar = ({ label, value, max, unit, now }: { label: string; value: number; max: number; unit: string; now?: boolean }) => (
  <div className={now ? 'rv-bar now' : 'rv-bar'}><span>{label}</span><i><b style={{ width: `${Math.max(3, (value / max) * 100)}%` }} /></i><span>{value}{unit}</span></div>
);
const Dots = ({ n }: { n: number }) => <span className="rv-dots" aria-label={`5칸 중 ${n}칸`}>{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= n ? 'on' : ''} />)}</span>;
const Feel = ({ name, a, b }: { name: string; a?: number; b?: number }) => b == null ? null : (
  <div className="rv-feel"><b>{name}</b>{a != null && <><Dots n={a} /><span>에서</span></>}<Dots n={b} /></div>
);
const Row = ({ name, children }: { name: string; children?: ReactNode }) => children ? <div className="rv-row"><b>{name}</b><div>{children}</div></div> : null;

export interface ReportViewProps { report: Report2; name: string; month: string; history: Body[]; slimmind?: boolean; sample?: boolean }

/** 적지 않은 칸은 구역째 사라지고, 남은 구역의 바탕색이 번갈아 다시 정해진다. */
export default function ReportView({ report: r, name, month, history, slimmind, sample }: ReportViewProps) {
  const has = blocksOf(r);
  const changes = has.has('move') ? poseChanges(r) : [];
  const views = (['side', 'front'] as View[]).filter(v => r.photos?.[v]?.now && has.has('move'));
  const best = [...changes].sort((a, b) => b.score - a.score)[0];
  const [view, setView] = useState<View>(best && ['shoulder', 'pelvis', 'head', 'lean'].includes(best.key) && views.includes('front') ? 'front' : views[0] ?? 'side');
  const shown = r.photos?.[view];
  const rows = bodyRows(history, month), goal = goalOf(r, history, month);
  const moved = changes.filter(c => c.tone !== 'same').sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
  const still = changes.filter(c => c.tone === 'same');
  const tests = has.has('move') ? (r.tests ?? []).filter(t => t.l1 != null || t.r1 != null) : [];
  const hasFirst = rows.some(x => x.first != null), hasPrev = rows.some(x => x.prev != null);
  const sections: { key: string; tone?: Tone; node: ReactNode }[] = [];
  const add = (key: string, ok: unknown, node: ReactNode, tone?: Tone) => { if (ok) sections.push({ key, node, tone }); };
  const changeRow = (c: (typeof changes)[number]) => (
    <div className="rv-change" key={c.key}><b>{c.name}</b><strong className={c.tone}>{c.text}</strong><span>전 {c.before}, 지금 {c.now}</span></div>
  );

  add('pose', changes.length, <>
    <h2>4주 동안 이렇게 달라졌어요</h2>
    {(moved.length ? moved : still).map(changeRow)}
    {moved.length > 0 && still.length > 0 && <details><summary>거의 같은 {still.length}가지도 보기</summary>{still.map(changeRow)}</details>}
    <p className="rv-small">{sample ? '이 예시는 선을 손으로 맞췄어요. ' : 'AI가 사진에서 찾은 '}참고 자료이며 병원 진단이 아니에요.</p>
  </>);

  const squat = has.has('move') && r.squat?.now ? squatText(r.squat.before, r.squat.now) : null;
  const teamBoth = filled(r.found) && filled(r.bodyFound);
  add('opinion', filled(r.found) || filled(r.bodyFound) || filled(r.reason) || filled(r.changed) || tests.length || squat, <>
    <h2>담당 선생님 소견</h2>
    <Row name={teamBoth ? '운동팀이 본 것' : '발견한 점'}>{filled(r.found) && r.found}</Row>
    <Row name={teamBoth ? '바디팀이 본 것' : '손으로 확인한 점'}>{filled(r.bodyFound) && r.bodyFound}</Row>
    <Row name="이유">{filled(r.reason) && r.reason}</Row>
    <Row name="그래서 바꾼 것">{filled(r.changed) && r.changed}</Row>
    <Row name="팔 들고 맨몸 스쿼트">{squat}</Row>
    {tests.map(t => (
      <Row key={t.name} name={t.name}>
        {([['왼쪽', t.l0, t.l1], ['오른쪽', t.r0, t.r1]] as const).map(([side, a, b]) => b == null ? null : (
          <div className="rv-side" key={side}><em>{side}</em>
            {a != null && <Bar label="처음" value={a} max={Math.max(t.l0 ?? 0, t.l1 ?? 0, t.r0 ?? 0, t.r1 ?? 0)} unit={t.unit} />}
            <Bar label="지금" now value={b} max={Math.max(t.l0 ?? 0, t.l1 ?? 0, t.r0 ?? 0, t.r1 ?? 0)} unit={t.unit} /></div>))}
        <span className="rv-small">{testText(t)}</span>
      </Row>))}
    {teamBoth && filled(r.conclusion) && <p className="rv-note"><span>두 팀의 결론</span>{r.conclusion}</p>}
  </>);

  add('voice', filled(r.said0) && filled(r.said1), <>
    <h2>하신 말씀이 달라졌어요</h2>
    <div className="rv-voice"><p><span>처음</span>{r.said0}</p><p><span>이번 달</span>{r.said1}</p></div>
  </>);

  add('body', rows.length, <>
    <p className="rv-kicker">인바디 결과</p><h2>{bodyTitle(rows)}</h2>
    {hasPrev ? (
      <table className="rv-table"><thead><tr><th></th>{hasFirst && <th>처음</th>}<th>지난번</th><th>지금</th><th>차이</th></tr></thead>
        <tbody>{rows.map(x => <tr key={x.key}><th>{x.name}<small>{x.unit}</small></th>{hasFirst && <td>{x.first ?? ''}</td>}<td>{x.prev ?? ''}</td><td className="now">{x.now}</td><td>{x.d == null ? '' : x.d === 0 ? '같음' : `${x.d > 0 ? '+' : ''}${x.d}`}</td></tr>)}</tbody></table>
    ) : <div className="rv-nums">{rows.map(x => <div key={x.key}><b>{x.now}<small>{x.unit}</small></b>{x.name}</div>)}</div>}
    {goal && <div className="rv-goal"><b>{goal.done ? `목표 ${goal.goal}kg을 이뤘어요` : `목표까지 ${goal.left}kg 남았어요`}</b>
      {!goal.first && <i><b style={{ width: `${goal.pct}%` }} /></i>}
      {goal.reward && <span>{goal.done ? `올패스 목표 달성으로 이용권 ${goal.reward}만원을 적립해 드려요` : `목표를 이루면 이용권 ${goal.reward}만원을 적립해 드려요`}</span>}</div>}
  </>);

  const b = r.body ?? {}, girth = diff(b.girth0, b.girth1), girthSame = girth != null && Math.abs(girth) < girthNoise(b.area), pain = diff(b.pain0, b.pain1);
  add('part', has.has('body') && (b.now || b.girth1 != null || b.firmL1 != null || b.firmR1 != null || b.pain1 != null), <>
    <h2>{filled(b.area) ? `${b.area} 관리 변화` : '바디관리 변화'}</h2>
    {b.now && <div className={b.before ? 'rv-pair' : 'rv-pair one'}>{b.before && <figure className="rv-shot"><img src={b.before} alt="관리 전" /><figcaption>전</figcaption></figure>}<figure className="rv-shot now"><img src={b.now} alt="지금" /><figcaption>지금</figcaption></figure></div>}
    {b.girth1 != null && <div className="rv-change"><b>둘레</b><strong className={girth != null && !girthSame && girth < 0 ? 'good' : 'same'}>{girth == null ? `${b.girth1}cm` : girthSame ? '거의 같아요' : `${Math.abs(girth)}cm ${girth < 0 ? '줄었어요' : '늘었어요'}`}</strong>{girth != null && <span>전 {b.girth0}cm, 지금 {b.girth1}cm</span>}</div>}
    <Feel name="왼쪽 단단함" a={b.firmL0} b={b.firmL1} /><Feel name="오른쪽 단단함" a={b.firmR0} b={b.firmR1} />
    {b.pain1 != null && <div className="rv-change"><b>눌렀을 때 아픔</b><strong className={pain != null && pain <= -PAIN_NOISE ? 'good' : 'same'}>{pain == null ? `10점 중 ${b.pain1}점` : Math.abs(pain) < PAIN_NOISE ? '거의 같아요' : `${Math.abs(pain)}점 ${pain < 0 ? '줄었어요' : '늘었어요'}`}</strong>{pain != null && <span>전 {b.pain0}점, 지금 {b.pain1}점 (10점이 가장 아픔)</span>}</div>}
    {b.now && b.before && <p className="rv-small">조명과 자세에 따라 다르게 보일 수 있어요. 변화는 사람마다 달라요.</p>}
  </>);

  const c = r.circ ?? {};
  add('circ', has.has('circ') && (c.cares?.length || c.heavy1 != null || c.fresh1 != null || filled(c.said)), <>
    <h2>{filled(c.said) ? `"${c.said}"` : '쉬는 시간도 이렇게 챙겼어요'}</h2>
    {!!c.cares?.length && <p>이번 달에는 {c.cares.join(', ')}를 받으셨어요.</p>}
    <Feel name="몸이 무거움" a={c.heavy0} b={c.heavy1} /><Feel name="아침이 개운함" a={c.fresh0} b={c.fresh1} />
  </>);
  const s = r.scalp ?? {};
  add('scalp', has.has('scalp') && (filled(s.said) || s.tight1 != null), <><h2>{filled(s.said) ? `"${s.said}"` : '헤드스파 뒤 느낌'}</h2><Feel name="목과 두피 뻐근함" a={s.tight0} b={s.tight1} /></>);
  add('solo', has.has('solo') && (r.solo?.count || filled(r.solo?.skill)), <><h2>혼자서도 해내셨어요</h2>{r.solo?.count ? <p className="rv-big">{r.solo.count}번</p> : null}{filled(r.solo?.skill) && <p>{r.solo!.skill}까지 혼자 할 수 있게 되었어요.</p>}</>);
  add('comfort', has.has('comfort') && filled(r.comfort), <><h2>이번 달 편안해진 점</h2><p>{r.comfort}</p></>);
  add('prepost', has.has('prepost') && r.prepost, <><h2>천천히, 순서대로 넓혀가요</h2><div className="rv-steps">{['순환', '바디관리', '운동'].map((n, i) => <div key={n} className={i + 1 === r.prepost ? 'me' : ''}><em>{i + 1 < r.prepost! ? '지나왔어요' : i + 1 === r.prepost ? '지금 여기' : '다음'}</em><b>{n}</b></div>)}</div><p className="rv-small">통증, 열, 심한 붓기가 있으면 먼저 수술한 병원에 연락해 주세요.</p></>);

  add('why', has.has('move') && r.stage, <>
    <h2>왜 지금 이 운동일까요?</h2>
    <div className="rv-steps">{STAGES.map((g, i) => <div key={g.name} className={i + 1 === r.stage ? 'me' : ''}><em>{i + 1 < r.stage! ? '지나왔어요' : i + 1 === r.stage ? '지금 여기' : '다음'}</em><b>{i + 1}. {g.name}</b>{g.text}</div>)}</div>
    <div className="rv-two"><p><b>지금 쉬면</b>아직 몸에 익기 전이라 예전 자세로 돌아가기 쉬워요.</p>
      <p><b>이 단계를 마치면</b>{r.stage === 1 ? '찾은 근육으로 오래 버티는 연습을 시작해요.' : r.stage === 2 ? '계단이나 앉기처럼 매일 하는 움직임에 옮겨요.' : '혼자서도 이어 갈 수 있는 몸이 돼요.'}</p></div>
    {filled(r.wish) && <p className="rv-wish">{`"${r.wish}"`}<br />처음 하신 이 말씀에 가까워지려고 하는 운동이에요.</p>}
  </>, 'deep');

  add('next', filled(r.next) || filled(r.mission), <>
    {filled(r.next) && <p className="rv-note first"><span>다음 단계로 넘어가는 기준</span>{r.next}</p>}
    {filled(r.mission) && <p className="rv-mission"><span>집에서는 이것 하나만</span>{r.mission}</p>}
  </>);

  const menu = r.rec && menuOf(r.rec.id), why = menu?.why?.find(w => w.id === r.rec?.why) ?? menu?.why?.[0];
  add('rec', menu && why, menu && why && <>
    <p className="rv-kicker">담당 선생님이 한 가지만 추천해요</p><h2>{menu.name}</h2>
    <Row name="지금 상태">{filled(r.rec?.state) ? r.rec!.state : why.state}</Row><Row name="어떤 관리인가요">{menu.what}</Row><Row name={`${name}님께 좋은 이유`}>{why.good}</Row>
    {menu.trial && <Row name="이렇게 해 보세요">1회만 받아 보고, 달라진 점이 있는지 다음 방문 때 함께 확인해요.</Row>}
    <a className="rv-btn" href="https://pf.kakao.com/_wxcAcG/chat" target="_blank" rel="noopener">카톡으로 물어보기</a>
    <p className="rv-small">지금 이용권과 별도인 유료 관리예요. 느끼는 변화는 사람마다 달라요.</p>
  </>, 'rec');

  add('slim', slimmind, (
    <a className="rv-slim" href="https://slimmind.kr/babalounge?utm_source=report" target="_blank" rel="noopener"><div className="rv-in">
      <p className="rv-kicker">아직 바디코드를 모르신다면</p><h2>다음 달이 시작되기 전에<br />이것부터 해 보세요</h2>
      <p>선생님은 {name}님의 <b>몸</b>을 봐요. 그런데 몸을 바꾸는 시간은 센터 밖이 훨씬 길어요. 바디코드는 <b>먹는 것, 자는 것, 자꾸 실패한 이유</b>를 봐요. 두 가지를 함께 알아야 다음 달 계획이 더 정확해져요.</p>
      <div className="rv-code"><div><span>나의 바디코드</span><b>BC - ?</b><span>다이어트 MBTI, 16가지 중 나는?</span></div></div>
      <ul><li>나는 왜 자꾸 실패했을까?</li><li>내 몸에는 어떤 식단이 맞을까?</li><li>유산소가 먼저일까, 근력이 먼저일까?</li><li>안 오는 날에는 뭘 해야 할까?</li></ul>
      <p className="rv-get"><b>결과지 9장 + 4주 1:1 코칭</b>매일 식단, 운동, 회복을 알려 드려요</p>
      <p className="rv-price">커피 한 잔보다 싼 <b>하루 1,393원</b>4주 39,000원</p>
      <span className="rv-btn">내 바디코드 알아보기</span>
      <p className="rv-small">처음 하시는 분께 선생님들이 가장 먼저 권하는 유료 서비스예요. 안 하셔도 지금 관리는 그대로 받으실 수 있어요. 병원 진단이 아니에요.</p>
    </div></a>
  ), 'raw');

  let band = 0;
  const visible = r.menus.map(m => ({ ...m, menu: menuOf(m.id) })).filter(m => m.menu && !m.menu.hidden);
  return (
    <article className="rv">
      <header className={shown?.now ? 'rv-hero' : 'rv-hero plain'}><div className="rv-in">
        <div><p className="rv-kicker">바바 바디라운지 {monthName(month)} 리포트</p><h1>{name}님,<br />{headline(r, history, month)}</h1>
          {visible.length > 0 && <p>{visible.map(m => m.menu!.name).join(', ')}{r.visits ? `, 이번 달 ${r.visits}번 함께했어요` : ''}</p>}</div>
        {shown?.now && <div><div className={shown.before ? 'rv-pair' : 'rv-pair one'}>{shown.before && <Photo photo={shown.before} view={view} label="4주 전" />}<Photo photo={shown.now} view={view} label="지금" now /></div>
          {views.length > 1 && <div className="rv-tabs">{views.map(v => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{v === 'front' ? '앞모습' : '옆모습'}</button>)}</div>}</div>}
      </div></header>
      {sections.map(x => x.tone === 'raw' ? <section key={x.key}>{x.node}</section>
        : <section key={x.key} className={`rv-sec ${x.tone ?? (band++ % 2 ? 'tint' : '')}`}><div className="rv-in">{x.node}</div></section>)}
      <footer className="rv-sec"><div className="rv-in">
        <p>읽다가 궁금한 점이 있으면 받은 카톡에 바로 답장해 주세요.</p>
        <div className="rv-end">{filled(r.coach) && <div><span>담당</span><b>{r.coach}</b></div>}
          {visible.filter(m => m.left != null).map(m => <div key={m.id}><span>{visible.length > 1 ? `${m.menu!.name} 남은 횟수` : '남은 횟수'}</span><b>{m.left}회</b></div>)}
          {r.nextDate && <div><span>다음에 만나는 날</span><b>{day(r.nextDate)}</b></div>}</div>
        {sample && <p className="rv-small">예시 리포트예요. 이름, 수치, 소견은 지어낸 내용이에요.</p>}
      </div></footer>
    </article>
  );
}
