'use client';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { angleOf, AREAS, checkOf, CHECKS, GRADES, missing, titleOf, toggleNext, verdict, type CheckItem, type Reading } from '@/lib/checks';
import CheckFigure from './CheckFigure';
import './check.css';

const clamp = (n: number) => Math.max(0, Math.min(1, n));
function shrink(src: CanvasImageSource, w: number, h: number) {
  const k = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
  return { photo: c.toDataURL('image/jpeg', 0.85), ratio: c.width / c.height };
}

function Timer({ label, value, max, onChange }: { label: string; value?: number; max?: number; onChange: (n?: number) => void }) {
  const [from, setFrom] = useState<number | null>(null), [now, setNow] = useState(0);
  const save = useRef(onChange);
  useEffect(() => { save.current = onChange; });
  useEffect(() => {
    if (from == null) return;
    const t = setInterval(() => {
      const s = (Date.now() - from) / 1000;
      if (max && s >= max) { setFrom(null); save.current(max); } else setNow(s);
    }, 100);
    return () => clearInterval(t);
  }, [from, max]);
  const press = () => {
    if (from == null) { setNow(0); setFrom(Date.now()); } else { save.current(Math.max(1, Math.round((Date.now() - from) / 1000))); setFrom(null); }
  };
  return <div className="ck-timer"><label><span>{label}</span><input inputMode="numeric" value={from != null ? Math.floor(now) : value ?? ''} readOnly={from != null} aria-label={`${label} 초`}
    onChange={e => { const n = parseInt(e.target.value.replace(/\D/g, ''), 10); onChange(Number.isNaN(n) ? undefined : Math.min(n, max ?? 600)); }} />초</label>
    <button type="button" className={from != null ? 'on' : ''} onClick={press}>{from != null ? '멈추기' : '시간 재기'}</button></div>;
}

function Camera({ ghost, guide, onShot, onClose, onFail }: { ghost?: string; guide: string; onShot: (p: { photo: string; ratio: number }) => void; onClose: () => void; onFail: () => void }) {
  const video = useRef<HTMLVideoElement>(null), box = useRef<HTMLDivElement>(null), fail = useRef(onFail), [ready, setReady] = useState(false), [show, setShow] = useState(true);
  useEffect(() => { fail.current = onFail; });
  useEffect(() => {
    let stream: MediaStream | undefined, dead = false;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } }).then(s => {
      if (dead) return s.getTracks().forEach(t => t.stop());
      stream = s; video.current!.srcObject = s; return video.current!.play().then(() => setReady(true));
    }).catch(() => { if (!dead) fail.current(); });
    box.current?.focus();
    return () => { dead = true; stream?.getTracks().forEach(t => t.stop()); };
  }, []);
  return <div className="ck-cam" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="사진 찍기" onKeyDown={e => e.key === 'Escape' && onClose()}>
    <div className="ck-view"><video ref={video} playsInline muted />{ghost && show && <img src={ghost} alt="" />}</div>
    <p>{ghost ? '흐리게 보이는 지난달 사진에 몸을 맞춰 주세요.' : `${guide} 나오게 찍어 주세요.`}</p>
    <div className="ck-cambar"><button type="button" onClick={onClose}>닫기</button>
      <button type="button" className="shot" disabled={!ready} onClick={() => { const v = video.current!; onShot(shrink(v, v.videoWidth, v.videoHeight)); }}>찍기</button>
      {ghost ? <button type="button" aria-pressed={show} onClick={() => setShow(!show)}>{show ? '겹침 끄기' : '겹침 켜기'}</button> : <span />}</div></div>;
}

function Points({ names, x, onChange }: { names: [string, string]; x: Reading; onChange: (pts: Reading['pts']) => void }) {
  const box = useRef<HTMLDivElement>(null), drag = useRef(-1), pts = x.pts ?? [];
  const at = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: clamp((e.clientX - r.left) / r.width), y: clamp((e.clientY - r.top) / r.height) }; };
  const put = (e: PointerEvent) => { const p = at(e), next = [...pts]; next[drag.current] = p; onChange(next); };
  const start = (e: PointerEvent) => {
    const p = at(e), r = box.current!.getBoundingClientRect();
    if (pts.length < 2) drag.current = pts.length;
    else drag.current = [0, 1].sort((a, b) => Math.hypot((pts[a].x - p.x) * r.width, (pts[a].y - p.y) * r.height) - Math.hypot((pts[b].x - p.x) * r.width, (pts[b].y - p.y) * r.height))[0];
    box.current!.setPointerCapture(e.pointerId); put(e);
  };
  return <div className="ck-pts"><p>{pts.length < 2 ? <><b>{pts.length + 1}번</b> {names[pts.length]}을 눌러 주세요</> : '점을 끌어서 고칠 수 있어요'}</p>
    <div ref={box} className="ck-img" onPointerDown={start} onPointerMove={e => drag.current >= 0 && put(e)} onPointerUp={() => { drag.current = -1; }} onPointerCancel={() => { drag.current = -1; }}>
      <img src={x.photo} alt="방금 넣은 사진" draggable={false} />
      {pts.length === 2 && <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d={`M${pts[0].x * 100} ${pts[0].y * 100}L${pts[1].x * 100} ${pts[1].y * 100}`} /></svg>}
      {pts.map((p, i) => <i key={i} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}>{i + 1}</i>)}</div>
    {pts.length > 0 && <button type="button" className="ck-link" onClick={() => onChange([])}>점 다시 찍기</button>}</div>;
}

const beforeText = (i: CheckItem) => {
  const b = i.before, k = checkOf(i.id).kind;
  if (!b) return null;
  if (k === 'sec') return b.sec == null ? null : `${b.sec}초`;
  if (k === 'sides') return [b.l != null && `왼발 ${b.l}초`, b.r != null && `오른발 ${b.r}초`].filter(Boolean).join(', ');
  if (k === 'grade') return b.grade == null ? null : GRADES[b.grade];
  const a = angleOf(i.id, b); return a == null ? null : `${a}도`;
};

function Card({ item, camera, onChange }: { item: CheckItem; camera: boolean; onChange: (i: CheckItem) => void }) {
  const c = checkOf(item.id), n = item.now ?? {}, set = (p: Partial<Reading>) => onChange({ ...item, now: { ...n, ...p } });
  const file = useRef<HTMLInputElement>(null), [open, setOpen] = useState(false), [bad, setBad] = useState(''), v = verdict(item), was = beforeText(item);
  const take = async (f?: File) => {
    if (!f) return;
    try { const m = await createImageBitmap(f); setBad(''); set({ ...shrink(m, m.width, m.height), pts: undefined }); m.close(); }
    catch { setBad('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'); }
  };
  const shoot = () => (camera && !!navigator.mediaDevices?.getUserMedia ? setOpen(true) : file.current?.click());
  return <li className="ck-card">
    <div className="ck-head"><CheckFigure id={item.id} /><div><em>{c.team === 'move' ? '운동팀' : '바디팀'}</em><h3>{titleOf(item)}</h3><p>{was ? <>지난달 <b>{was}</b></> : '처음 재는 항목이에요'}</p></div></div>
    <p>{c.how}</p><p className="ck-stop">{c.stop}</p>
    {item.id === 'cell' && (item.before ? null : <div className="ck-chips" role="group" aria-label="볼 곳">{AREAS.map(a => <button type="button" key={a} aria-pressed={item.area === a} onClick={() => onChange({ ...item, area: a })}>{a}</button>)}</div>)}
    {c.kind === 'sec' && <Timer label="버틴 시간" value={n.sec} onChange={sec => set({ sec })} />}
    {c.kind === 'sides' && <><Timer label="왼발" value={n.l} max={c.max} onChange={l => set({ l })} /><Timer label="오른발" value={n.r} max={c.max} onChange={r => set({ r })} /></>}
    {c.kind === 'grade' && <div className="ck-list" role="group" aria-label="보이는 정도">{GRADES.map((g, i) => <button type="button" key={g} aria-pressed={n.grade === i} onClick={() => set({ grade: i })}>{g}</button>)}</div>}
    {n.photo && c.points && <Points names={c.points} x={n} onChange={pts => set({ pts })} />}
    {(item.before?.photo || (n.photo && !c.points)) && <div className="rv-pair">
      {item.before?.photo && <figure className="rv-shot"><img src={item.before.photo} alt="지난달 사진" /><figcaption>지난달</figcaption></figure>}
      {n.photo && !c.points && <figure className="rv-shot now"><img src={n.photo} alt="이번 달 사진" /><figcaption>지금</figcaption></figure>}</div>}
    <div className="ck-shoot"><button type="button" onClick={shoot}>{n.photo ? '사진 다시 찍기' : `사진 찍기${c.points ? '' : ' (선택)'}`}</button><span>{c.photo} 나오게</span>
      <input ref={file} type="file" accept="image/*" hidden onChange={e => { take(e.target.files?.[0]); e.target.value = ''; }} /></div>
    {bad && <p role="alert" className="ck-stop">{bad}</p>}
    {n.photo && <label className="ck-show"><input type="checkbox" checked={!!item.showPhoto} onChange={e => onChange({ ...item, showPhoto: e.target.checked })} /><span>고객이 사진을 리포트에 넣어도 된다고 했어요<small>{c.points ? '끄면 사진 대신 그림으로 보여요' : '끄면 사진은 안 보여요'}</small></span></label>}
    <p className={`ck-now ${v?.tone ?? ''}`} aria-live="polite">{v ? v.text : c.points && n.photo ? '점 두 개를 찍으면 각도가 나와요' : '아직 안 쟀어요'}</p>
    {open && <Camera ghost={item.before?.photo} guide={c.photo} onShot={p => { set({ ...p, pts: undefined }); setOpen(false); }} onClose={() => setOpen(false)} onFail={() => { setOpen(false); setBad('카메라를 열 수 없어서 앨범으로 바꿨어요. 버튼을 다시 눌러 주세요.'); file.current?.click(); }} />}
  </li>;
}

export interface CheckPanelProps { items: CheckItem[]; teams?: ('move' | 'body')[]; camera?: boolean; onChange: (items: CheckItem[]) => void }
/** 위: 이번 달에 잴 것. 아래: 다음 달에 비교할 것 고르기. */
export default function CheckPanel({ items, teams = ['move', 'body'], camera = true, onChange }: CheckPanelProps) {
  const need = missing(items), put = (n: CheckItem) => onChange(items.map(i => (i.id === n.id ? n : i)));
  return <div className="ck rv">
    <section><h2>이번 달에 잴 것</h2>
      {items.length ? <ul>{items.map(i => <Card key={i.id} item={i} camera={camera} onChange={put} />)}</ul> : <p>아직 고른 것이 없어요. 아래에서 고르면 첫 기록을 넣는 칸이 여기에 생겨요.</p>}</section>
    <section className="ck-next"><h2>다음 달에 비교할 것</h2><p>두세 가지면 충분해요. 고른 것은 다음 달 이 화면 맨 위에 저절로 떠요.</p>
      {teams.map(t => <div key={t}><b>{t === 'move' ? '운동팀' : '바디팀'}</b><div className="ck-chips">{CHECKS.filter(c => c.team === t).map(c => <button type="button" key={c.id} aria-pressed={!!items.find(i => i.id === c.id)?.next} onClick={() => onChange(toggleNext(items, c.id))}>{c.name}</button>)}</div></div>)}
      {need.length > 0 && <p className="ck-need" role="status">다음 달에 비교하려면 오늘 기록이 있어야 해요. 남은 것: <b>{need.map(titleOf).join(', ')}</b></p>}</section>
  </div>;
}
