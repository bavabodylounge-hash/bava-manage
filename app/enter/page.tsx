'use client';
import { useState } from 'react';

/** 열쇠는 주소의 # 뒤에 있어서 서버 기록이나 카톡 미리보기에 남지 않는다. */
export default function EnterPage() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const enter = async () => {
    const key = window.location.hash.slice(1);
    if (!key) { setMessage('링크가 잘렸어요. 받은 링크를 처음부터 끝까지 다시 눌러 주세요.'); return; }
    // 카톡 안에서 열면 등록이 카톡에만 남으므로 휴대폰의 기본 브라우저로 옮긴다
    if (/KAKAOTALK/i.test(navigator.userAgent)) {
      window.location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(window.location.href)}`;
      setMessage('인터넷 창이 새로 열리면 거기서 한 번 더 눌러 주세요.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      if (res.ok) { window.location.replace('/'); return; }
      setMessage((await res.json() as { error?: string }).error || '등록하지 못했어요.');
    } catch {
      setMessage('인터넷 연결을 확인해 주세요.');
    }
    setBusy(false);
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-gray-50">
      <div className="bg-white rounded-2xl shadow-sm p-8 w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">바바 바디라운지 직원 화면</h1>
        <p className="text-gray-700">버튼을 누르면 이 기기가 등록돼요. 다음부터는 바로 열려요.</p>
        <button onClick={enter} disabled={busy} className="w-full rounded-lg py-3 font-bold text-white bg-purple-900 disabled:opacity-50">
          {busy ? '등록하고 있어요' : '이 기기 등록하기'}
        </button>
        {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
        <p className="text-sm text-gray-500">여러 사람이 함께 쓰는 컴퓨터에서는 등록하지 마세요.</p>
      </div>
    </main>
  );
}
