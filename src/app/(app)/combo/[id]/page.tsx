import { notFound } from "next/navigation";
import Link from "next/link";
import { MiniAppHeader } from "@/components/ui/MiniAppHeader";
import { RentSheet } from "@/components/rent/RentSheet";
import { combos, formatVND, getItem } from "@/data/catalog";
import { ItemPhoto } from "@/components/ui/ItemPhoto";

export function generateStaticParams() {
  return combos.map((c) => ({ id: c.id }));
}

export default async function ComboPage({ params }: PageProps<"/combo/[id]">) {
  const { id } = await params;
  const combo = combos.find((c) => c.id === id);
  if (!combo) notFound();

  const comboItems = combo.itemIds.map((itemId) => getItem(itemId)!);
  const full = comboItems.reduce((sum, i) => sum + i.pricePerDay, 0);
  const price = Math.round(full * (1 - combo.discount));
  const deposit = comboItems.reduce((sum, i) => sum + i.deposit, 0);

  return (
    <>
      <MiniAppHeader title={combo.name} backHref="/" />

      <main className="flex flex-1 flex-col">
        <div className={`grid aspect-[4/3] gap-0.5 overflow-hidden bg-white ${comboItems.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
          {comboItems.map((i) => (
            <ItemPhoto key={i.id} item={i} size={430 / comboItems.length} ratio={(4 / 3) / comboItems.length} eager className="size-full" />
          ))}
        </div>

        <section className="flex flex-col gap-1 bg-white p-4">
          <p className="text-xs text-gray-500">Combo cuối tuần · giảm {combo.discount * 100}%</p>
          <h2 className="text-lg font-semibold">{combo.name}</h2>
          <p className="text-sm text-gray-600">{combo.tagline}</p>
          <p className="mt-1 text-xl font-bold text-brand-600">
            {formatVND(price)}
            <span className="text-sm font-normal text-gray-500"> / ngày</span>{" "}
            <span className="text-sm font-normal text-gray-400 line-through">{formatVND(full)}</span>
          </p>
          <p className="text-sm text-gray-600">Đặt cọc {formatVND(deposit)} · hoàn tự động khi trả đồ</p>
        </section>

        <section className="mt-2 bg-white p-4">
          <h3 className="mb-2 font-semibold">Gồm {comboItems.length} món</h3>
          <ul className="divide-y divide-gray-100">
            {comboItems.map((i) => (
              <li key={i.id}>
                <Link href={`/item/${i.id}`} className="flex items-center gap-3 py-3">
                  <ItemPhoto item={i} size={48} className="size-12 shrink-0 rounded-xl" />
                  <span className="flex-1 text-sm font-medium">{i.name}</span>
                  <span className="text-sm text-gray-500">{formatVND(i.pricePerDay)}/ngày</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="sticky bottom-[57px] mt-auto border-t border-gray-200 bg-white p-3">
          <RentSheet itemIds={combo.itemIds} comboId={combo.id} />
        </div>
      </main>
    </>
  );
}
