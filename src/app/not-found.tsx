import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
      <div className="text-5xl mb-4">☯</div>
      <h1 className="text-2xl font-bold mb-2">페이지를 찾을 수 없어요</h1>
      <p className="text-sm text-muted-foreground mb-8">
        삭제되었거나 잘못된 주소입니다
      </p>
      <Link
        href="/"
        className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity"
      >
        홈으로 돌아가기
      </Link>
    </main>
  )
}
