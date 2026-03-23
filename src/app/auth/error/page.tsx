import Link from 'next/link'

export default function AuthErrorPage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 text-center">
      <p className="text-4xl mb-4">☯</p>
      <h1 className="text-xl font-bold mb-2">로그인에 실패했습니다</h1>
      <p className="text-sm text-muted-foreground mb-6">
        다시 시도하거나 다른 방법으로 로그인해주세요
      </p>
      <Link
        href="/"
        className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90"
      >
        홈으로 돌아가기
      </Link>
    </main>
  )
}
