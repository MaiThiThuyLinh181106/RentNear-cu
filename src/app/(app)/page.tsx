import Link from "next/link";
import { IntroGuide } from "@/components/IntroGuide";
import { ItemCard } from "@/components/ItemCard";
import { MiniAppHeader } from "@/components/MiniAppHeader";
import { PromoBanner } from "@/components/PromoBanner";
import { categories, combos, formatVND, getItem, items, STATION } from "@/lib/catalog";

export default function HomePage() {
  const popular = items.filter((i) => i.popular);

  return (
    <>
      <MiniAppHeader title="RentNear" />
      <IntroGuide />

      <main className="flex flex-col gap-5 pb-6">
        {/* Trạm hiện tại */}
        <section className="bg-brand-600 px-4 pb-5 pt-1 text-white">
          <p className="text-xs text-white/80">Trạm của bạn</p>
          <p className="text-lg font-semibold">📍 {STATION.name}</p>
          <p className="text-xs text-white/80">{STATION.location} · mở 24/7</p>
          <div className="mt-4 rounded-2xl bg-white p-4 text-gray-900">
            <p className="font-semibold">Cần là có – ngay trong khu nhà bạn.</p>
            <p className="mt-1 text-sm text-gray-600">Không mua. Không chờ. Không nhờ.</p>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] text-gray-600">
              <Step n={1} label="Chọn đồ & thanh toán" />
              <Step n={2} label="Quét QR trên tủ" />
              <Step n={3} label="Lấy đồ trong 5 phút" />
            </div>
          </div>
        </section>

        {/* Ưu đãi: đổi theo trạng thái demo của người xem */}
        <section className="px-4">
          <PromoBanner />
        </section>

        {/* Danh mục */}
        <section className="px-4">
          <h2 className="mb-3 font-semibold">Danh mục</h2>
          <div className="grid grid-cols-5 gap-2">
            {categories.map((c) => (
              <Link key={c.slug} href={`/c/${c.slug}`} className="flex flex-col items-center gap-1 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm" aria-hidden>
                  {c.emoji}
                </span>
                <span className="text-[11px] leading-tight text-gray-700">{c.name}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Combo */}
        <section>
          <h2 className="mb-3 px-4 font-semibold">Combo cuối tuần</h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-4">
            {combos.map((combo) => {
              const comboItems = combo.itemIds.map((id) => getItem(id)!);
              const full = comboItems.reduce((sum, i) => sum + i.pricePerDay, 0);
              return (
                <Link
                  key={combo.id}
                  href={`/combo/${combo.id}`}
                  className="w-64 shrink-0 rounded-2xl bg-white p-4 shadow-sm active:scale-[0.98]"
                >
                  <p className="text-3xl" aria-hidden>
                    {comboItems.map((i) => i.emoji).join(" ")}
                  </p>
                  <p className="mt-2 font-semibold">{combo.name}</p>
                  <p className="text-xs text-gray-500">{combo.tagline}</p>
                  <p className="mt-2 text-sm">
                    <span className="font-semibold text-brand-600">{formatVND(Math.round(full * (1 - combo.discount)))}</span>{" "}
                    <span className="text-gray-400 line-through">{formatVND(full)}</span>
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Thuê nhiều nhất */}
        <section className="px-4">
          <h2 className="mb-3 font-semibold">Được thuê nhiều nhất</h2>
          <div className="grid grid-cols-2 gap-3">
            {popular.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function Step({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-xl bg-brand-50 px-1 py-2">
      <span className="mx-auto mb-1 flex size-6 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{n}</span>
      {label}
    </div>
  );
}
