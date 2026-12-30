'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cleanDrafts, dropDraft, readDraft, saveDraft } from '@/lib/draft';
import { missing, titleOf } from '@/lib/checks';
import { MENUS, menuOf, RECOMMENDABLE } from '@/lib/menus';
import { BAD_PHOTO, hideFace, readPhoto, uploadShots } from '@/lib/photo';
import { CARES, CAUTIONS, PARTS, PHRASES } from '@/lib/phrases';
import { findPose } from '@/lib/pose';
import { blocksOf, filled, hasContent, headline, METRICS, monthName, opened, unopened, type Body, type PosePhoto, type Report2, type View } from '@/lib/report2';
import CheckPanel, { Points } from './CheckPanel';
import ReportView from './ReportView';
import './editor.css';

export interface Draft { report: Report2; body: Omit<Body, 'month'>; slim: boolean; cautions: string[] }
export interface ReportEditorProps {
  name: string; month: string; history: Body[]; initial: Draft; height?: number; male?: boolean; draftKey?: string; poseBase?: string; camera?: boolean;
  /** 사진 한 장을 올리고 주소를 돌려준다. 연습 화면에는 없다. */
  send?: (file: Blob) => Promise<string>;
  /** 저장하고 고객 주소를 돌려준다. */
  onSave: (d: Draft) => Promise<string>;
  after?: ReactNode | ((d: Draft) => ReactNode);
}

const Chips = ({ items, on, label, onPick }: { items: readonly { id: string; name: string }[]; on: (id: string) => boolean; label: string; onPick: (id: string) => void }) => (
  <div className="ck-chips" role="group" aria-label={label}>{items.map(i => <button type="button" key={i.id} aria-pressed={on(i.id)} onClick={() => onPick(i.id)}>{i.name}</button>)}</div>
);
const names = (a: readonly string[]) => a.map(x => ({ id: x, name: x }));

function Num({ label, unit, value, was, onChange }: { label: string; unit: string; value?: number; was?: number; onChange: (n?: number) => void }) {
  const [text, setText] = useState(value == null ? '' : String(value));
  return <label className="ed-num"><span>{label}{was != null && <small>지난번 {was}{unit}</small>}</span><input inputMode="decimal" value={text} onChange={e => {
    const t = e.target.value.replace(',', '.').replace(/[^\d.]/g, ''); setText(t); const n = parseFloat(t); onChange(Number.isFinite(n) ? n : undefined);
  }} /><i>{unit}</i></label>;
}
/** 문장을 눌러 넣고 이어서 고친다. 다시 누르면 빠진다. */
function Text({ label, hint, value = '', picks = [], one, onChange }: { label: string; hint?: string; value?: string; picks?: readonly string[]; one?: boolean; onChange: (s: string) => void }) {
  const pick = (p: string) => onChange(value.includes(p) ? value.replace(p, '').replace(/ {2,}/g, ' ').trim() : one ? p : [value.trim(), p].filter(Boolean).join(' '));
  return <div className="ed-text"><label><span>{label}</span><textarea rows={value.length > 60 ? 4 : 2} value={value} placeholder={hint} onChange={e => onChange(e.target.value)} /></label>
    {picks.length > 0 && <details><summary>문장 골라 넣기</summary><div className="ck-list">{picks.map(p => <button type="button" key={p} aria-pressed={value.includes(p)} onClick={() => pick(p)}>{p}</button>)}</div></details>}</div>;
}
function Five({ label, ends, value, was, onChange }: { label: string; ends: [string, string]; value?: number; was?: number; onChange: (n?: number) => void }) {
  return <div className="ed-five" role="group" aria-label={label}><b>{label}{was != null && <small>지난번 {was}점</small>}</b><div>{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-pressed={value === n} onClick={() => onChange(value === n ? undefined : n)}>{n}</button>)}</div><p><span>1 {ends[0]}</span><span>5 {ends[1]}</span></p></div>;
}

function PhotoPick({ label, url, busy, children, onFile, onRemove }: { label: string; url?: string; busy?: string; children?: ReactNode; onFile: (f: File) => void; onRemove: () => void }) {
  return <div className="ed-photo"><b>{label}</b>
    {url && (children ?? <img src={url} alt={label} />)}
    <label className={url ? 'again' : 'pick'}><input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />{url ? '바꾸기' : <><strong aria-hidden="true">+</strong>사진 고르기</>}</label>
    {url && <button type="button" className="ck-link" onClick={onRemove}>빼기</button>}
    {busy && <p role="status">{busy}</p>}</div>;
}

const SIDE3 = ['귀', '어깨 옆', '골반 옆'];
function BodyShot({ view, label, photo, poseBase, onBusy, onChange }: { onBusy: (on: boolean) => void; view: View; label: string; photo?: PosePhoto; poseBase?: string; onChange: (p?: PosePhoto, quiet?: boolean) => void }) {
  const [busy, setBusy] = useState(''), [note, setNote] = useState(''), [hide, setHide] = useState(false), [hand, setHand] = useState<PosePhoto['pts'][string][] | null>(null), run = useRef(0);
  const pick = async (f: File, old?: string) => {
    const id = ++run.current, live = () => run.current === id;
    setNote(''); setHand(null); setHide(false); setBusy('사진을 여는 중이에요');
    let shot;
    try { shot = await readPhoto(f); } catch { if (live()) { setBusy(''); setNote(BAD_PHOTO); if (old) onChange(undefined, true); } return; }
    if (!live()) return;
    onChange({ ...shot, pts: {} }, !!old);
    setBusy('AI가 어깨와 골반을 찾고 있어요. 처음 한 번은 1분쯤 걸려요');
    try {
      const got = await findPose(shot.url, view, poseBase);
      if (!live()) return;
      if (got) { onChange({ ...shot, ...got.photo, url: await hideFace(shot.url, got.face) }, !!old); setNote(`얼굴을 가렸어요. ${got.warn}`.trim()); }
      else { setNote(`사람을 찾지 못했어요. 얼굴은 직접 가려 주세요.${view === 'side' ? ' 점도 직접 찍을 수 있어요.' : ''}`); setHide(true); }
    } catch { if (live()) { setNote('AI를 불러오지 못했어요. 인터넷을 확인하고 사진을 다시 골라 주세요. 사진만 넣는 것은 괜찮아요.'); setHide(true); } }
    if (live()) setBusy('');
  };
  // 예전 리포트에서 이어 온 사진: 사본을 받아 얼굴을 가리고 선을 긋는다. 원래 사진은 그대로 둔다.
  const old = photo && !photo.ratio ? photo.url : '', open = useRef(pick), send = useRef(onChange);
  useEffect(() => { open.current = pick; send.current = onChange; });
  useEffect(() => {
    if (!old) return;
    let dead = false;
    (async () => {
      setBusy('예전 리포트의 사진을 가져오는 중이에요');
      try {
        const res = await fetch(old); if (!res.ok) throw new Error(String(res.status));
        const f = new File([await res.blob()], 'old.jpg');
        if (!dead) await open.current(f, old);
      } catch { if (!dead) { setBusy(''); send.current(undefined, true); setNote('예전 사진을 가져오지 못했어요. 예전 리포트에는 그대로 있어요. 앨범에서 골라 주세요.'); } }
    })();
    return () => { dead = true; };
  }, [old]);
  const cover = async (x: number, y: number) => { if (!photo) return; setHide(false); try { onChange({ ...photo, url: await hideFace(photo.url, { x, y, r: 0.075 }) }); setNote('얼굴을 가렸어요.'); } catch { setNote('얼굴을 가리지 못했어요. 사진을 다시 골라 주세요.'); } };
  const tell = useRef(onBusy);
  useEffect(() => { tell.current = onBusy; });
  useEffect(() => { tell.current(!!busy); return () => tell.current(false); }, [busy]);
  const has = !!photo && Object.keys(photo.pts).length > 0;
  return <PhotoPick label={label} url={photo?.url} busy={busy || (photo ? '' : note)} onFile={pick} onRemove={() => { run.current++; setBusy(''); setNote(''); setHide(false); setHand(null); onChange(undefined); }}>
    {photo && (hand ? <Points names={SIDE3} x={{ photo: photo.url, pts: hand }} onChange={p => { const q = p ?? []; setHand(q); onChange({ ...photo, pts: q.length === 3 ? { e: q[0], s: q[1], h: q[2] } : {} }); }} />
      : <button type="button" className={hide ? 'ed-shot hide' : 'ed-shot'} disabled={!hide} aria-label={hide ? '얼굴을 눌러 가리기' : label} onClick={e => { const b = e.currentTarget.getBoundingClientRect(); cover((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); }}>
        <img src={photo.url} alt={label} />{Object.entries(photo.pts).map(([k, p]) => <i key={k} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }} />)}</button>)}
    {!busy && <p role="status">{hide ? <b>사진에서 얼굴을 한 번 눌러 주세요. </b> : null}{note}</p>}
    {!busy && <div className="ed-links">{!hide && <button type="button" className="ck-link" onClick={() => { setHand(null); setHide(true); }}>얼굴 가리기</button>}{view === 'side' && !hand && <button type="button" className="ck-link" onClick={() => { setHide(false); setHand(has ? [photo!.pts.e, photo!.pts.s, photo!.pts.h] : []); }}>{has ? '점 고치기' : '점 직접 찍기'}</button>}{hand && <button type="button" className="ck-link" onClick={() => setHand(null)}>점 다 찍었어요</button>}</div>}
  </PhotoPick>;
}

function Part({ title, done, open, children }: { title: string; done: unknown; open?: boolean; children: ReactNode }) {
  return <details className="ed-part" open={open}><summary><b>{title}</b><em className={done ? 'yes' : ''}>{done ? '적었어요' : '비어 있음'}</em></summary><div>{children}</div></details>;
}

function Sent({ name, month, link, line, onBack, after }: { name: string; month: string; link: string; line: string; onBack: () => void; after?: ReactNode }) {
  const [text, setText] = useState(`${name}님, 바바 바디라운지예요.\n${monthName(month)} 변화 리포트가 나왔어요.\n\n${line}.\n아래를 눌러 확인해 주세요.\n\n${link}`), [said, setSaid] = useState('');
  const top = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo(0, 0); top.current?.focus(); }, []);
  const copy = (t: string) => { const no = () => setSaid('복사하지 못했어요. 글을 길게 눌러 복사해 주세요.'); if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => setSaid('복사했어요. 고객 카톡에 붙여 넣어 주세요.'), no); else no(); };
  const share = () => { if (navigator.share) navigator.share({ text }).then(() => setSaid('보내기 창을 열었어요.'), e => { if ((e as Error).name !== 'AbortError') copy(text); }); else copy(text); };
  return <div className="ed-sent"><h1 ref={top} tabIndex={-1}>저장했어요</h1><p>아래 글을 {name}님께 보내면 돼요. 고쳐 쓸 수도 있어요. 카톡에는 월말 리포트 그림이 함께 떠요.</p>
    <textarea rows={9} value={text} aria-label="카톡으로 보낼 글" onChange={e => setText(e.target.value)} />
    <button type="button" className="rv-btn" onClick={share}>카톡으로 보내기</button><div className="ed-two"><button type="button" onClick={() => copy(text)}>글과 주소 복사</button><button type="button" onClick={() => copy(link)}>주소만 복사</button><a href={link} target="_blank" rel="noopener">고객 화면 열기</a></div>
    <p role="status">{said}</p><button type="button" className="ck-link" onClick={onBack}>리포트 고치기</button>{after}</div>;
}

export default function ReportEditor({ name, month, history, initial, height, male, draftKey, poseBase, camera = true, send, onSave, after }: ReportEditorProps) {
  const [d, setD] = useState(initial), [found, setFound] = useState<Draft | null>(null), [ready, setReady] = useState(!draftKey), [seed, setSeed] = useState(0), [look, setLook] = useState(false), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [link, setLink] = useState('');
  const working = useRef(new Set<string>()), mark = (k: string) => (on: boolean) => { if (on) working.current.add(k); else working.current.delete(k); };
  const touched = useRef(false), r = d.report, has = blocksOf(r), past = history.filter(h => h.month < month);
  useEffect(() => {
    if (!draftKey) return;
    cleanDrafts().then(() => readDraft<Draft>(draftKey)).then(x => { if (x) setFound(x); setReady(true); });
  }, [draftKey]);
  useEffect(() => {
    if (!draftKey || !touched.current || link) return;
    const t = setTimeout(() => saveDraft(draftKey, d), 700);
    return () => clearTimeout(t);
  }, [d, draftKey, link]);
  const up = (f: (x: Draft) => Draft, quiet?: boolean) => { if (!quiet) touched.current = true; setErr(''); setD(f); };
  const set = (p: Partial<Report2>) => up(x => ({ ...x, report: { ...x.report, ...p } }));
  const sub = <K extends 'body' | 'circ' | 'scalp' | 'solo'>(k: K, p: Partial<NonNullable<Report2[K]>>) => up(x => ({ ...x, report: { ...x.report, [k]: { ...x.report[k], ...p } } }));
  const shot = (v: View, w: 'before' | 'now', p?: PosePhoto, quiet?: boolean) => up(x => ({ ...x, report: { ...x.report, photos: { ...x.report.photos, [v]: { ...x.report.photos?.[v], [w]: p } } } }), quiet);
  const lastOf = (k: keyof Draft['body']) => past.filter(h => h[k] != null).at(-1)?.[k];

  const noHeat = d.cautions.some(c => c === CAUTIONS[0] || c === CAUTIONS[1]);
  const ok = (m: (typeof MENUS)[number]) => !(noHeat && m.heat) && !(m.women && male) && !(m.clinic && (d.cautions.includes(CAUTIONS[0]) || d.cautions.includes(CAUTIONS[2])));
  const recs = RECOMMENDABLE.filter(m => !r.menus.some(x => x.id === m.id) && ok(m)), rec = r.rec && menuOf(r.rec.id);
  const weight = d.body.weight ?? lastOf('weight'), low = r.goalWeight && height ? r.goalWeight / (height / 100) ** 2 < 18.5 : false;
  const need = missing(r.checks ?? []);

  const save = async () => {
    if (!r.menus.length) return setErr('이용한 관리를 하나 이상 골라 주세요.');
    if (!hasContent(r, d.body)) return setErr('고객에게 보여 줄 내용이 아직 없어요. 사진, 인바디, 소견 가운데 하나는 넣어 주세요.');
    if (rec && !ok(rec)) return setErr(`${rec.name}는 이 고객에게 권할 수 없어요. 추천 관리를 바꿔 주세요.`);
    if (working.current.size || (has.has('move') && unopened(r))) return setErr('전신 사진에서 얼굴을 가리고 있어요. 끝난 뒤에 다시 눌러 주세요.');
    setErr(''); setBusy('저장하는 중이에요');
    try {
      const ready = send ? await uploadShots({ ...d, report: opened(r) }, send, (x, n, all) => { setD(x); setBusy(`사진 올리는 중 ${n} / ${all}`); }) : d;
      const url = await onSave(ready);
      if (draftKey) await dropDraft(draftKey);
      touched.current = false; setLink(url);
    } catch (e) { setErr(`저장하지 못했어요. 쓴 내용은 그대로 있으니 다시 눌러 주세요. (${e instanceof Error ? e.message : e})`); }
    setBusy('');
  };

  if (!ready) return <p className="ed rv" role="status">불러오는 중이에요</p>;
  if (found) return <div className="ed rv ed-sent"><h1>쓰던 리포트가 있어요</h1><p>{name}님 {monthName(month)} 리포트를 쓰다가 멈췄어요. 이 휴대폰에만 있어요.</p>
    <button type="button" className="rv-btn" onClick={() => { touched.current = true; setD(found); setSeed(s => s + 1); setFound(null); }}>이어서 쓰기</button><button type="button" className="ck-link" onClick={() => { dropDraft(draftKey!); setFound(null); }}>지우고 새로 쓰기</button></div>;
  if (link) return <div className="ed rv"><Sent name={name} month={month} link={link} line={headline(r, [...past, { month, ...d.body }], month)} onBack={() => setLink('')} after={typeof after === 'function' ? after(d) : after} /></div>;

  const text = (k: 'found' | 'bodyFound' | 'reason' | 'changed' | 'conclusion' | 'next' | 'mission' | 'rest', label: string, hint?: string, one?: boolean) =>
    <Text label={label} hint={hint} value={r[k]} picks={PHRASES[k]} one={one} onChange={s => set({ [k]: s })} />;

  return <div className="ed rv" key={seed}>
    <Part title="이용한 관리" done={r.menus.length} open>
      <Chips label="이용한 관리" items={MENUS} on={id => r.menus.some(m => m.id === id)} onPick={id => set({ menus: r.menus.some(m => m.id === id) ? r.menus.filter(m => m.id !== id) : [...r.menus, { id }] })} />
      {r.menus.map((m, i) => { const put = (p: object) => set({ menus: r.menus.map((x, k) => (k === i ? { ...x, ...p } : x)) }); return <div className="ed-count" key={m.id}><b>{menuOf(m.id)?.name}</b><Num label="처음 끊은 횟수" unit="회" value={m.total} onChange={total => put({ total })} /><Num label="남은 횟수" unit="회" value={m.left} onChange={left => put({ left })} /></div>; })}
      {r.menus.length > 0 && <Num label="이번 달 방문" unit="번" value={r.visits} onChange={visits => set({ visits })} />}
      <h3>조심할 점 <small>고객에게 안 보여요</small></h3><Chips label="조심할 점" items={names(CAUTIONS)} on={c => d.cautions.includes(c)} onPick={c => up(x => ({ ...x, cautions: x.cautions.includes(c) ? x.cautions.filter(q => q !== c) : [...x.cautions, c] }))} />
      {d.cautions.length > 0 && <p className="ck-stop">병원에서 괜찮다고 한 범위 안에서만 운동과 관리를 해 주세요.{noHeat && ' 온열과 EMS가 들어간 관리는 추천에서 뺐어요.'}</p>}
    </Part>

    {!r.menus.length && <p className="ed-hint">관리를 고르면 그 관리에 맞는 칸만 아래에 나와요.</p>}

    {has.has('move') && <Part title="전신 사진 비교" done={r.photos?.side?.now || r.photos?.front?.now}>
      <p>휴대폰 앨범에서 골라 주세요. AI가 얼굴을 가리고 선을 그어요. 분석은 이 휴대폰 안에서만 해요.</p>
      {(['side', 'front'] as View[]).map(v => <div key={v}><h3>{v === 'side' ? '옆모습' : '앞모습'}</h3><div className="ed-pair"><BodyShot view={v} onBusy={mark(`${v}0`)} label="4주 전" photo={r.photos?.[v]?.before} poseBase={poseBase} onChange={(p, q) => shot(v, 'before', p, q)} /><BodyShot view={v} onBusy={mark(`${v}1`)} label="지금" photo={r.photos?.[v]?.now} poseBase={poseBase} onChange={(p, q) => shot(v, 'now', p, q)} /></div></div>)}
    </Part>}

    {(has.has('move') || has.has('body')) && <Part title="월말 비교" done={(r.checks ?? []).length > 0 && !need.length}>
      <CheckPanel items={r.checks ?? []} teams={[...(has.has('move') ? ['move' as const] : []), ...(has.has('body') ? ['body' as const] : [])]} camera={camera} onChange={checks => set({ checks })} />
    </Part>}

    {has.has('body') && <Part title="바디관리 사진" done={r.body?.now}>
      <h3>부위</h3><Chips label="부위" items={names(PARTS)} on={a => r.body?.area === a} onPick={area => sub('body', { area: r.body?.area === area ? undefined : area })} />
      <div className="ed-pair">{(['before', 'now'] as const).map(w => <PartShot key={w} label={w === 'before' ? '전' : '지금'} url={r.body?.[w]} onChange={url => sub('body', { [w]: url })} />)}</div>
    </Part>}

    {r.menus.length > 0 && <>
      <Part title="인바디" done={Object.values(d.body).some(v => v != null)}>
        <p>잰 것만 적어요. 비운 칸은 고객에게 안 보여요.</p>
        {METRICS.map(m => <Num key={m.key} label={m.name} unit={m.unit} value={d.body[m.key]} was={lastOf(m.key)} onChange={n => up(x => ({ ...x, body: { ...x.body, [m.key]: n } }))} />)}
        <Num label="목표 몸무게" unit="kg" value={r.goalWeight} onChange={goalWeight => set({ goalWeight })} />
        {(low || (r.goalWeight && weight && r.goalWeight < weight * 0.8)) && <p className="ck-stop">목표가 많이 낮아요. {low ? '키에 비해 저체중이 되는 몸무게예요. ' : ''}목표를 다시 정해 주세요.</p>}
      </Part>
      <Part title="담당 선생님 소견" done={filled(r.found) || filled(r.bodyFound) || filled(r.reason) || filled(r.changed)}>
        <p>문장을 골라 넣고, 이 고객만의 이야기를 한 줄 더해 주세요. 자판의 마이크로 말해도 돼요.</p>
        {has.has('move') && text('found', '운동팀이 본 것')}{(has.has('body') || !has.has('move')) && text('bodyFound', has.has('body') ? '바디팀이 본 것' : '손으로 확인한 점')}
        {text('reason', '이유')}{text('changed', '그래서 바꾼 것')}{has.has('move') && has.has('body') && text('conclusion', '두 팀의 결론', undefined, true)}
      </Part>
      <Part title="고객이 한 말과 느낌" done={filled(r.said1) || filled(r.circ?.said) || filled(r.scalp?.said) || r.circ?.heavy1 != null}>
        <p>꾸미지 말고 하신 말씀 그대로 적어 주세요.</p>
        <Text label="처음 하신 말씀" hint="예: 퇴근할 때면 어깨가 돌처럼 굳어요" value={r.said0} onChange={said0 => set({ said0 })} /><Text label="이번 달에 하신 말씀" hint="예: 저녁에 어깨를 덜 주물러요" value={r.said1} onChange={said1 => set({ said1 })} />
        {has.has('circ') && <><h3>순환관리</h3><Chips label="받은 순환관리" items={names(CARES)} on={x => !!r.circ?.cares?.includes(x)} onPick={x => sub('circ', { cares: r.circ?.cares?.includes(x) ? r.circ.cares.filter(q => q !== x) : [...(r.circ?.cares ?? []), x] })} />
          <Five label="몸이 무거움" ends={['가벼움', '무거움']} value={r.circ?.heavy1} was={r.circ?.heavy0} onChange={heavy1 => sub('circ', { heavy1 })} /><Five label="아침이 개운함" ends={['안 개운함', '개운함']} value={r.circ?.fresh1} was={r.circ?.fresh0} onChange={fresh1 => sub('circ', { fresh1 })} />
          <Text label="받고 나서 하신 말씀" hint="예: 받고 간 날은 푹 자요" value={r.circ?.said} onChange={said => sub('circ', { said })} /></>}
        {has.has('scalp') && <><h3>헤드스파</h3><Five label="목과 두피 뻐근함" ends={['편함', '뻐근함']} value={r.scalp?.tight1} was={r.scalp?.tight0} onChange={tight1 => sub('scalp', { tight1 })} /><Text label="헤드스파 뒤 하신 말씀" value={r.scalp?.said} onChange={said => sub('scalp', { said })} /></>}
        {has.has('solo') && <><h3>무인필라테스</h3><Num label="혼자 한 횟수" unit="번" value={r.solo?.count} onChange={count => sub('solo', { count })} /><Text label="혼자 할 수 있게 된 것" picks={PHRASES.skill} one value={r.solo?.skill} onChange={skill => sub('solo', { skill })} /></>}
        {has.has('comfort') && <Text label="이번 달 편안해진 점" picks={PHRASES.comfort} value={r.comfort} onChange={comfort => set({ comfort })} />}
      </Part>
      <Part title="다음 달 계획" done={filled(r.next) || filled(r.mission) || r.stage}>
        {has.has('move') && <><h3>지금 단계</h3><Chips label="지금 단계" items={[{ id: '1', name: '1. 깨우기' }, { id: '2', name: '2. 버티기' }, { id: '3', name: '3. 생활에서 쓰기' }]} on={x => String(r.stage) === x} onPick={x => set({ stage: r.stage === +x ? undefined : +x })} />
          {r.stage && <>{text('rest', '지금 쉬면', '비워 두면 기본 문장이 나가요', true)}<Text label="고객이 처음 바란 것" hint="예: 사진 찍을 때 등이 굽어 보이지 않았으면" value={r.wish} onChange={wish => set({ wish })} /></>}</>}
        {has.has('prepost') && <><h3>회복 순서</h3><Chips label="회복 순서" items={[{ id: '1', name: '순환' }, { id: '2', name: '바디관리' }, { id: '3', name: '운동' }]} on={x => String(r.prepost) === x} onPick={x => set({ prepost: +x })} /></>}
        {has.has('move') && text('next', '다음 단계로 넘어가는 기준', undefined, true)}{text('mission', '집에서 할 것 하나', undefined, true)}
        <label className="ed-line"><span>다음에 만나는 날</span><input type="date" value={r.nextDate ?? ''} onChange={e => set({ nextDate: e.target.value || undefined })} /></label><label className="ed-line"><span>담당 선생님</span><input value={r.coach ?? ''} onChange={e => set({ coach: e.target.value })} /></label>
      </Part>
      <Part title="추천 관리" done={rec}>
        <p>이 고객에게 정말 도움이 될 것 하나만 골라 주세요.</p>
        <Chips label="추천할 관리" items={recs} on={x => r.rec?.id === x} onPick={x => set({ rec: r.rec?.id === x ? undefined : { id: x, why: menuOf(x)?.why?.[0].id } })} />
        {rec && r.rec && <>{rec.tip && <p className="ck-stop">{rec.tip}</p>}<h3>권하는 이유</h3><Chips label="권하는 이유" items={(rec.why ?? []).map(w => ({ id: w.id, name: w.label }))} on={x => r.rec?.why === x} onPick={why => set({ rec: { ...r.rec!, why } })} />
          <Text label="지금 이 고객의 상태" hint={rec.why?.find(w => w.id === r.rec?.why)?.state} value={r.rec.state} onChange={state => set({ rec: { ...r.rec!, state } })} />
          <label className="ed-line"><span>체험 금액</span><input value={r.rec.price ?? ''} placeholder="예: 1회 50,000원" onChange={e => set({ rec: { ...r.rec!, price: e.target.value } })} /></label><p>비워 두면 채팅에서 안내한다고 나와요.</p>
          {(r.menus.some(m => m.id === r.rec!.id) || !ok(rec)) && <p className="ck-stop">이 고객에게 권할 수 없는 관리예요. 다른 것을 골라 주세요.</p>}</>}
      </Part>
      <Part title="슬림마인드 안내" done={!d.slim || rec}><label className="ck-show"><input type="checkbox" checked={d.slim} onChange={e => up(x => ({ ...x, slim: e.target.checked }))} /><span>바디코드를 아직 안 해 봤어요<small>켜 두면 리포트 끝에 안내가 나와요</small></span></label></Part>
    </>}

    {need.length > 0 && <p className="ed-hint">다음 달에 비교하려면 아직 재야 해요: {need.map(titleOf).join(', ')}</p>}
    <div className="ed-bar">{(err || busy) && <p role={err ? 'alert' : 'status'} className={err ? 'bad' : ''}>{err || busy}</p>}<button type="button" disabled={!r.menus.length} onClick={() => setLook(true)}>미리 보기</button><button type="button" className="go" disabled={!!busy} onClick={save}>저장하고 보내기</button></div>
    {look && <Look onClose={() => setLook(false)}><ReportView report={opened(r)} name={name} month={month} history={[...past, { month, ...d.body }]} slimmind={d.slim} /></Look>}
  </div>;
}

function PartShot({ label, url, onChange }: { label: string; url?: string; onChange: (u?: string) => void }) {
  const [bad, setBad] = useState('');
  return <PhotoPick label={label} url={url} busy={bad} onFile={f => readPhoto(f).then(p => { setBad(''); onChange(p.url); }, () => setBad(BAD_PHOTO))} onRemove={() => onChange(undefined)} />;
}
function Look({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const b = box.current!; b.showModal(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  return <dialog ref={box} className="ed-look" aria-label="고객이 볼 화면" onClose={onClose}><div className="ed-lookbar"><b>고객이 볼 화면</b><button type="button" onClick={() => box.current?.close()}>닫기</button></div>{children}</dialog>;
}
