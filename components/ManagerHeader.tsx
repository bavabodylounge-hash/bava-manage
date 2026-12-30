'use client';

const logout = async () => {
  await fetch('/api/login', { method: 'DELETE' });
  window.location.href = '/login';
};

export default function ManagerHeader() {
  return (
    <header className="bava-gradient text-white shadow-lg no-print">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap gap-2 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-sm font-bold">B</div>
          <div>
            <div className="font-bold text-sm tracking-widest">BAVA BODY LOUNGE</div>
            <div className="text-white/70 text-xs tracking-wider">MANAGER SYSTEM</div>
          </div>
        </div>
        <nav className="flex flex-wrap gap-1">
          <a href="/" className="px-3 py-1.5 rounded-lg text-sm hover:bg-white/20 transition-colors">홈</a>
          <a href="/customers" className="px-3 py-1.5 rounded-lg text-sm hover:bg-white/20 transition-colors">고객 목록</a>
          <a href="/customers/new" className="px-3 py-1.5 rounded-lg text-sm bg-white/20 hover:bg-white/30 transition-colors font-semibold">+ 신규 등록</a>
          <button onClick={logout} className="px-3 py-1.5 rounded-lg text-sm hover:bg-white/20 transition-colors">로그아웃</button>
        </nav>
      </div>
    </header>
  );
}
