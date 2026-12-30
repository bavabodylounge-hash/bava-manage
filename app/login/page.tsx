'use client';
import { useState } from 'react';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.ok) { window.location.href = '/'; return; }
      setError((await res.json() as { error?: string }).error || '로그인하지 못했어요.');
    } catch {
      setError('인터넷 연결을 확인해 주세요.');
    }
    setBusy(false);
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-gray-50">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-sm p-8 w-full max-w-sm space-y-4">
        <h1 className="text-2xl font-bold text-gray-900">바바 바디라운지 직원 로그인</h1>
        <label className="block text-sm font-semibold text-gray-700">
          비밀번호
          <input type="password" autoComplete="current-password" required autoFocus value={password}
            onChange={e => setPassword(e.target.value)}
            className="mt-1 w-full border border-gray-300 rounded-lg px-4 py-3 text-base font-normal" />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg py-3 font-bold text-white bg-purple-900 disabled:opacity-50">
          {busy ? '확인하고 있어요' : '들어가기'}
        </button>
        <p className="text-sm text-gray-500">한 번 로그인하면 이 기기에서는 30일 동안 다시 묻지 않아요.</p>
      </form>
    </main>
  );
}
