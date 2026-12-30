import type { Metadata } from 'next';
import { headers } from 'next/headers';

/** 직원 링크를 고객 링크와 헷갈리지 않게, 카톡에서 다른 그림으로 보이게 한다. */
export async function generateMetadata(): Promise<Metadata> {
  const title = '직원 전용 화면 (고객에게 보내지 마세요)', description = '직원 휴대폰을 등록하는 링크예요.';
  return { title, description, robots: { index: false, follow: false }, openGraph: { title, description, images: [{ url: `https://${(await headers()).get('host') ?? ''}/og/staff.jpg`, width: 1200, height: 630 }] } };
}

export default function EnterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
