import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { loginRequired, roleOf } from '@/lib/requireSession';

/** 회원과 리포트 전체를 파일 하나로 내려받는다. 읽기만 하고 아무것도 바꾸지 않는다. 대표 기기만. */
export async function GET(req: NextRequest) {
  const role = roleOf(req);
  if (!role) return loginRequired();
  if (role !== 'owner') return NextResponse.json({ error: '전체 저장은 대표 링크로 등록한 기기에서만 할 수 있어요.' }, { status: 403 });
  try {
    const all = async (name: string) => (await getAdminDb().collection(name).get()).docs.map(d => ({ id: d.id, ...d.data() }));
    const [bava_customers, bava_reports] = await Promise.all([all('bava_customers'), all('bava_reports')]);
    return NextResponse.json({ savedAt: new Date().toISOString(), counts: { bava_customers: bava_customers.length, bava_reports: bava_reports.length }, bava_customers, bava_reports }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('[backup]', e);
    return NextResponse.json({ error: '전체 저장을 하지 못했어요. 잠시 뒤 다시 눌러 주세요.' }, { status: 500 });
  }
}
