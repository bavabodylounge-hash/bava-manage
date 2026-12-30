'use client';
import { useState } from 'react';

export default function BackupButton() {
  const [say, setSay] = useState(''), [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true); setSay('모으는 중이에요');
    try {
      const res = await fetch('/api/backup'), j = await res.json() as { error?: string; counts?: { bava_customers: number; bava_reports: number } };
      if (!res.ok || !j.counts) throw new Error(j.error ?? '전체 저장을 하지 못했어요.');
      const a = document.createElement('a'), d = new Date();
      a.href = URL.createObjectURL(new Blob([JSON.stringify(j, null, 1)], { type: 'application/json' }));
      a.download = `바바_회원기록_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setSay(`회원 ${j.counts.bava_customers}명, 리포트 ${j.counts.bava_reports}개를 파일에 담았어요. 몸 정보가 들어 있으니 다른 사람에게 보내지 마세요.`);
    } catch (e) { setSay(e instanceof Error ? e.message : '전체 저장을 하지 못했어요.'); }
    setBusy(false);
  };
  return <div className="card">
    <h2 className="font-bold text-gray-800">전체 기록 저장해 두기</h2>
    <p className="text-gray-600 mt-1">회원과 리포트를 파일 하나로 내려받아요. 대표 기기에서만 돼요.</p>
    <button type="button" onClick={run} disabled={busy} className="mt-3 min-h-[48px] px-5 rounded-xl border border-purple-700 text-purple-800 font-semibold disabled:opacity-50">파일로 저장하기</button>
    <p role="status" className="mt-2 text-gray-700">{say}</p>
  </div>;
}
