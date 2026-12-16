import Link from "next/link";
import { IntroGuide } from "@/components/rent/IntroGuide";
import { ItemCard } from "@/components/rent/ItemCard";
import { MiniAppHeader } from "@/components/ui/MiniAppHeader";
import { PromoBanner } from "@/components/rent/PromoBanner";
import { StationHero } from "@/components/station/StationHero";
import { categories, combos, formatVND, getItem, items } from "@/data/catalog";
import { ItemPhoto } from "@/components/ui/ItemPhoto";

export default function HomePage() {
  const popular = items.filter((i) => i.popular);

  return (
    <>
      <MiniAppHeader title="RentNear" />
      <IntroGuide />

      <main className="flex flex-col gap-6 pb-8">
        <StationHero />

        {/* 3 bước thuê, nổi lên trên phần đầu trang */}
        <section className="relative z-10 -mt-14 px-4">
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white p-3 shadow-lg shadow-brand-900/10 ring-1 ring-slate-100">
            <Step n={1} label="Chọn đồ và thanh toán" />
            <Step n={2} label="Quét QR trên tủ" />
            <Step n={3} label="Lấy đồ trong 5 phút" />
          </div>
        </section>

        {/* Ưu đãi: đổi theo trạng thái demo của người xem */}
        <section className="px-4">
          <PromoBanner />
        </section>

        {/* Danh mục */}
        <section className="px-4">
          <SectionTitle title="Danh mục" />
          <div className="grid grid-cols-5 gap-2">
            {categories.map((c) => (
              <Link key={c.slug} href={`/c/${c.slug}`} className="flex flex-col items-center gap-1 text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm ring-1 ring-slate-100" aria-hidden>
                  {c.emoji}
                </span>
                <span className="text-[11px] font-medium leading-tight text-slate-700">{c.name}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Combo */}
        <section>
          <div className="px-4"><SectionTitle title="Combo cuối tuần" note="Tiết kiệm 15%" /></div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-4">
            {combos.map((combo) => {
              const comboItems = combo.itemIds.map((id) => getItem(id)!);
              const full = comboItems.reduce((sum, i) => sum + i.pricePerDay, 0);
              return (
                <Link
                  key={combo.id}
                  href={`/combo/${combo.id}`}
                  className="w-64 shrink-0 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100 active:scale-[0.98]"
                >
                  <div className="flex h-24 gap-0.5 overflow-hidden rounded-xl">
                    {comboItems.map((i) => (
                      <ItemPhoto key={i.id} item={i} size={240 / comboItems.length} ratio={(240 / comboItems.length) / 96} className="h-full min-w-0 flex-1" />
                    ))}
                  </div>
                  <p className="mt-2 font-semibold">{combo.name}</p>
                  <p className="text-xs text-slate-500">{combo.tagline}</p>
                  <p className="mt-2 text-sm">
                    <span className="font-semibold text-brand-600">{formatVND(Math.round(full * (1 - combo.discount)))}</span>{" "}
                    <span className="text-slate-400 line-through">{formatVND(full)}</span>
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Thuê nhiều nhất */}
        <section className="px-4">
          <SectionTitle title="Được thuê nhiều nhất" />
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
    <div className="flex flex-col items-center gap-1.5 px-1 py-1 text-center text-[11px] font-medium leading-tight text-slate-700">
      <span className="flex size-7 items-center justify-center rounded-full bg-brand-100 font-display text-xs font-bold text-brand-800">
        {n}
      </span>
      {label}
    </div>
  );
}

function SectionTitle({ title, note }: { title: string; note?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between">
      <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
      {note ? <span className="text-xs font-semibold text-brand-700">{note}</span> : null}
    </div>
  );
}
