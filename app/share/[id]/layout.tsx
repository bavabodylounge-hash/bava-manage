import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getAdminDb } from '@/lib/firebaseAdmin';

/** 카톡으로 보냈을 때 뜨는 그림과 제목. 고객 이름이나 몸 정보는 넣지 않는다. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params, host = (await headers()).get('host') ?? '';
  let month = '';
  if (/^[A-Za-z0-9]{10,40}$/.test(id)) {
    try { month = String((await getAdminDb().collection('bava_reports').doc(id).get()).data()?.reportMonth ?? ''); } catch { /* 제목에 달만 빠진다 */ }
  }
  const title = `바바 바디라운지 ${/^\d{4}-\d{2}$/.test(month) ? `${Number(month.slice(5))}월 ` : ''}변화 리포트`, description = '이번 달 달라진 점과 다음 달 계획을 확인해 보세요.';
  const images = [{ url: `https://${host}/og/report.jpg`, width: 1200, height: 630, alt: '바바 바디라운지 월말 변화 리포트' }];
  return { title, description, robots: { index: false, follow: false }, openGraph: { title, description, images, type: 'website', locale: 'ko_KR' }, twitter: { card: 'summary_large_image', title, description, images } };
}

export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
