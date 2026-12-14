import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center gap-3 bg-white p-8 text-center">
      <span className="text-5xl" aria-hidden>
        🔍
      </span>
      <p className="font-semibold">Không tìm thấy trang này</p>
      <Link href="/" className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white">
        Về trang chủ
      </Link>
    </main>
  );
}
