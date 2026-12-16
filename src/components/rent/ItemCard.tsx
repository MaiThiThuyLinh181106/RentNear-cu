import Link from "next/link";
import { formatVND, type Item } from "@/data/catalog";
import { ItemPhoto } from "@/components/ui/ItemPhoto";

export function ItemCard({ item }: { item: Item }) {
  return (
    <Link
      href={`/item/${item.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 transition active:scale-[0.98]"
    >
      <div className="relative aspect-[5/4] overflow-hidden bg-brand-50">
        <ItemPhoto item={item} size={180} ratio={5 / 4} className="size-full transition duration-300 group-hover:scale-105" />
        {item.tier === "cao-cap" ? (
          <span className="absolute left-2 top-2 rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-semibold text-amber-950">
            Cao cấp
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <p className="line-clamp-2 min-h-10 text-sm font-medium leading-5 text-ink">{item.name}</p>
        <p className="mt-1.5 text-[15px] font-bold text-brand-700">
          {formatVND(item.pricePerDay)}
          <span className="text-xs font-normal text-slate-500"> /ngày</span>
        </p>
        <p className="text-[11px] text-slate-500">Cọc {formatVND(item.deposit)}</p>
      </div>
    </Link>
  );
}
