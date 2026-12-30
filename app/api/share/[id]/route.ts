import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { forCustomer, type Report2 } from '@/lib/report2';

/** 고객에게 보여도 되는 항목만 보낸다. 직원 메모(monthlyNote, personality)는 넣지 않는다. */
const SHOWN = ['customerName', 'reportMonth', 'weight', 'height', 'bodyFat', 'muscleMass', 'programs',
  'aiFeedback', 'aiDirection', 'monthlyMission', 'nutrition'] as const;

const pick = (data: Record<string, unknown>, keys: readonly string[]) =>
  Object.fromEntries(keys.filter(k => data[k] != null).map(k => [k, data[k]]));

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = () => NextResponse.json({ error: 'not found' }, { status: 404 });
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) return missing();
  try {
    const reports = getAdminDb().collection('bava_reports');
    const data = (await reports.doc(id).get()).data();
    if (!data) return missing();
    const all = data.customerId ? (await reports.where('customerId', '==', data.customerId).get()).docs : [];
    const history = all.map(d => ({ id: d.id, ...pick(d.data(), ['reportMonth', 'weight', 'bodyFat', 'muscleMass', 'fatMass', 'visceral', 'bmr']), v2: !!d.data().v2 }));
    if (data.v2) {
      const report = { id, ...pick(data, ['customerName', 'reportMonth', 'slim']), v2: forCustomer(data.v2 as Report2) };
      return NextResponse.json({ report, history }, { headers: { 'Cache-Control': 'no-store' } });
    }
    return NextResponse.json({ report: { id, ...pick(data, SHOWN) }, history }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('[share]', e);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
