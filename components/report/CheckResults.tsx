import { angleOf, checkOf, GRADES, hasValue, titleOf, verdict, type CheckItem, type Reading } from '@/lib/checks';
import CheckFigure from './CheckFigure';
import './check.css';

const Bar = ({ label, value, max, now }: { label: string; value: number; max: number; now?: boolean }) => (
  <div className={now ? 'rv-bar now' : 'rv-bar'}><span>{label}</span><i><b style={{ width: `${Math.max(3, (value / max) * 100)}%` }} /></i><span>{value}초</span></div>
);
const Pic = ({ item, x, label, now }: { item: CheckItem; x?: Reading; label: string; now?: boolean }) => {
  const a = angleOf(item.id, x), photo = item.showPhoto && x?.photo;
  if (!photo && a == null) return null;
  return <figure className={now ? 'rv-shot now' : 'rv-shot'}>
    {photo ? <img src={x!.photo} alt={`${titleOf(item)} ${label}`} /> : <CheckFigure id={item.id} value={a} label={`${titleOf(item)} ${label} ${a}도`} />}
    <figcaption>{label}{a != null && ` ${a}도`}</figcaption></figure>;
};

/** 값이 있는 항목만 고객에게 보인다. */
export const shownChecks = (items: CheckItem[] = []) => items.filter(i => hasValue(i.id, i.now));

export default function CheckResults({ items }: { items: CheckItem[] }) {
  return <>{shownChecks(items).map(i => {
    const c = checkOf(i.id), v = verdict(i)!, b = i.before, n = i.now!;
    const pic = c.kind === 'angle' || i.showPhoto;
    const max = Math.max(b?.sec ?? 0, n.sec ?? 0, b?.l ?? 0, n.l ?? 0, b?.r ?? 0, n.r ?? 0, 1);
    const seen = (x?: Reading) => (i.showPhoto && !!x?.photo) || angleOf(i.id, x) != null;
    const count = pic ? Number(seen(b)) + Number(seen(n)) : 0;
    return <div className="ck-res" key={i.id}>
      <div className="ck-top"><b>{titleOf(i)}</b><strong className={v.tone}>{v.text}</strong></div>
      {count > 0 && <div className={`ck-pics rv-pair${count === 1 ? ' one' : ''}`}><Pic item={i} x={b} label="지난달" /><Pic item={i} x={n} label="지금" now /></div>}
      {c.kind === 'sec' && <>{b?.sec != null && <Bar label="지난달" value={b.sec} max={max} />}<Bar label="지금" value={n.sec!} max={max} now /></>}
      {c.kind === 'sides' && ([['왼발', b?.l, n.l], ['오른발', b?.r, n.r]] as const).map(([s, x, y]) => y == null ? null : <div className="rv-side" key={s}><em>{s}</em>{x != null && <Bar label="지난달" value={x} max={max} />}<Bar label="지금" value={y} max={max} now /></div>)}
      {c.kind === 'grade' && <p className="ck-grade">{b?.grade != null && <span>지난달<b>{GRADES[b.grade]}</b></span>}<span className="now">지금<b>{GRADES[n.grade!]}</b></span></p>}
    </div>;
  })}</>;
}
