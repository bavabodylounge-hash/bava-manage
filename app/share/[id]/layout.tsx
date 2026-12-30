import type { Metadata } from 'next';

/** 카톡으로 보냈을 때 뜨는 제목. 고객 이름이나 몸 정보는 넣지 않는다. */
export const metadata: Metadata = {
  title: '바바 바디라운지 변화 리포트',
  description: '이번 달에 달라진 점과 다음 달 계획이에요.',
  robots: { index: false, follow: false },
  openGraph: { title: '바바 바디라운지 변화 리포트', description: '이번 달에 달라진 점과 다음 달 계획이에요.' },
};

export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
