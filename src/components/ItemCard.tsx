import Link from "next/link";
import { formatVND, type Item } from "@/lib/catalog";

export function ItemCard({ item }: { item: Item }) {
  return (
    <Link href={`/item/${item.id}`} className="flex flex-col rounded-2xl border border-gray-100 bg-white p-3 shadow-sm active:scale-[0.98]">
      <div className="mb-2 flex aspect-square items-center justify-center rounded-xl bg-brand-50 text-5xl" aria-hidden>
        {item.emoji}
      </div>
      <p className="line-clamp-2 min-h-10 text-sm font-medium leading-5">{item.name}</p>
      <p className="mt-1 text-sm font-semibold text-brand-600">
        {formatVND(item.pricePerDay)}
        <span className="font-normal text-gray-500">/ngày</span>
      </p>
      {item.tier === "cao-cap" ? <span className="mt-1 w-fit rounded bg-amber-100 px-1.5 text-[10px] text-amber-800">Cao cấp</span> : null}
    </Link>
  );
}
