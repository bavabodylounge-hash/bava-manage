export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-gray-50">
      <div className="bg-white rounded-2xl shadow-sm p-8 w-full max-w-sm space-y-3">
        <h1 className="text-2xl font-bold text-gray-900">직원 전용 화면이에요</h1>
        <p className="text-gray-700">대표님께 받은 직원 링크를 이 기기에서 한 번 눌러 주세요. 그다음부터는 바로 열려요.</p>
        <p className="text-sm text-gray-500">고객님은 카톡으로 받은 리포트 링크를 눌러 주세요.</p>
      </div>
    </main>
  );
}
