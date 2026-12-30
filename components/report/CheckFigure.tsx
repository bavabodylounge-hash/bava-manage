import type { CheckId } from '@/lib/checks';

const skin = '#eadff0', line = '#7d5795', deep = '#3e2252';
/** 잰 각도대로 그려지는 그림. 고객 사진을 쓰지 않고도 변화를 보여 준다. */
export default function CheckFigure({ id, value, label }: { id: CheckId; value?: number; label?: string }) {
  const limb = { stroke: line, strokeWidth: 13, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const head = (x: number, y: number) => <circle cx={x} cy={y} r={15} fill={deep} />;
  let body;
  if (id === 'neck') {
    const a = Math.max(-20, Math.min(85, value ?? 40));
    body = <><path d="M36 152V84" stroke="#d3c0de" strokeWidth={6} strokeLinecap="round" /><path d="M62 154V92" {...limb} strokeWidth={34} />
      <g transform={`rotate(${-a / 2} 62 84)`}><path d="M62 88V66" {...limb} /><g transform={`rotate(${-a / 2} 64 46)`}>
        <circle cx={64} cy={46} r={23} fill={deep} /><path d="M84 37L97 48L84 53Z" fill={deep} /><path d="M64 46H128" stroke="#b83a52" strokeWidth={3} strokeDasharray="6 5" /></g></g></>;
  } else if (id === 'wall') {
    const a = ((value ?? 150) * Math.PI) / 180;
    body = <><path d="M30 6V156" stroke="#d3c0de" strokeWidth={8} strokeLinecap="round" /><path d="M54 152V72" {...limb} strokeWidth={24} />{head(54, 40)}
      <path d={`M56 74L${56 + Math.sin(a) * 62} ${74 + Math.cos(a) * 62}`} stroke="#fff" strokeWidth={17} strokeLinecap="round" /><path d={`M56 74L${56 + Math.sin(a) * 62} ${74 + Math.cos(a) * 62}`} {...limb} stroke="#b83a52" strokeWidth={11} /></>;
  } else if (id === 'plank') {
    body = <><path d="M8 128H152" stroke="#d3c0de" strokeWidth={5} strokeLinecap="round" /><path d="M50 84L92 96L140 116" {...limb} strokeWidth={18} /><path d="M50 86V118H74" {...limb} stroke={deep} strokeWidth={11} />{head(26, 74)}</>;
  } else if (id === 'one') {
    body = <><path d="M40 150H120" stroke="#d3c0de" strokeWidth={5} strokeLinecap="round" /><path d="M80 48V92" {...limb} strokeWidth={26} /><path d="M75 96V144" {...limb} /><path d="M88 96L104 116L90 134" {...limb} /><path d="M66 58L92 70M94 58L68 70" {...limb} stroke={deep} strokeWidth={9} />{head(80, 22)}</>;
  } else {
    const g = value ?? 1, h = g * 6, bumps = Array.from({ length: 6 }, (_, i) => `q10 ${-h} 20 0`).join('');
    body = <><path d={`M20 78${bumps}V140H20Z`} fill={skin} stroke={line} strokeWidth={5} strokeLinejoin="round" /><path d="M46 20Q30 44 44 70M114 20Q130 44 116 70" {...limb} stroke={deep} strokeWidth={14} /></>;
  }
  return <svg viewBox="0 0 160 160" className="ck-fig" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{body}</svg>;
}
