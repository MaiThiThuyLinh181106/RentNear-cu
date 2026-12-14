import Link from "next/link";

/** Thanh tiêu đề mô phỏng kiểu Mini App: tiêu đề bên trái, "viên nhộng" điều khiển bên phải. */
export function MiniAppHeader({ title, backHref }: { title: string; backHref?: string }) {
  return (
    <header className="sticky top-0 z-20 flex h-12 items-center gap-2 bg-brand-600 px-3 pt-[env(safe-area-inset-top)] text-white">
      {backHref ? (
        <Link href={backHref} aria-label="Quay lại" className="-ml-1 px-1 text-2xl leading-none">
          ‹
        </Link>
      ) : null}
      <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{title}</h1>
      <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-950">DEMO</span>
      <div className="flex items-center rounded-full border border-white/40 text-sm" aria-hidden>
        <span className="px-2.5 py-0.5">•••</span>
        <span className="h-4 w-px bg-white/40" />
        <span className="px-2.5 py-0.5">✕</span>
      </div>
    </header>
  );
}
