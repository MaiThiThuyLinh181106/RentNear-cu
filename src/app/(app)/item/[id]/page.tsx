import { notFound } from "next/navigation";
import { MiniAppHeader } from "@/components/ui/MiniAppHeader";
import { RentSheet } from "@/components/rent/RentSheet";
import { formatVND, getCategory, getItem, items, MEMBERSHIP, rentalsToBreakEven } from "@/data/catalog";
import { ItemPhoto } from "@/components/ui/ItemPhoto";

export function generateStaticParams() {
  return items.map((i) => ({ id: i.id }));
}

export default async function ItemPage({ params }: PageProps<"/item/[id]">) {
  const { id } = await params;
  const item = getItem(id);
  if (!item) notFound();

  const category = getCategory(item.category)!;
  const breakEven = rentalsToBreakEven(item);

  return (
    <>
      <MiniAppHeader title={item.name} backHref={`/c/${category.slug}`} />

      <main className="flex flex-1 flex-col">
        <div className="relative aspect-[4/3] overflow-hidden bg-brand-50">
          <ItemPhoto item={item} size={430} ratio={4 / 3} eager className="size-full" />
          <span className="absolute bottom-2 right-2 rounded-full bg-black/40 px-2 py-0.5 text-[10px] text-white">
            Ảnh minh hoạ · {item.photo.by} / Unsplash
          </span>
        </div>

        <section className="flex flex-col gap-1 bg-white p-4">
          <p className="text-xs text-gray-500">
            {category.emoji} {category.name}
          </p>
          <h2 className="text-lg font-semibold">{item.name}</h2>
          <p className="text-xl font-bold text-brand-600">
            {formatVND(item.pricePerDay)}
            <span className="text-sm font-normal text-gray-500"> / ngày</span>
          </p>
          <p className="text-sm text-gray-600">
            Đặt cọc {formatVND(item.deposit)} · hoàn tự động khi trả đồ
          </p>
          <p className="text-sm text-gray-600">
            Còn {item.stock} chiếc tại trạm · ngăn cỡ {item.lockerSize}
          </p>
        </section>

        <section className="mt-2 bg-white p-4">
          <h3 className="mb-2 font-semibold">Mô tả</h3>
          <p className="text-sm text-gray-700">{item.description}</p>
          <p className="mt-2 text-xs text-gray-500">✅ Đã vệ sinh – khử khuẩn và niêm phong sau mỗi lượt thuê.</p>
        </section>

        {/* So sánh Thuê vs Mua (báo cáo mục 3.4) */}
        <section className="mt-2 bg-white p-4">
          <h3 className="mb-3 font-semibold">Thuê hay mua?</h3>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-brand-50 p-3">
              <p className="text-xs text-gray-600">Thuê 1 ngày</p>
              <p className="font-bold text-brand-700">{formatVND(item.pricePerDay)}</p>
            </div>
            <div className="rounded-xl bg-gray-100 p-3">
              <p className="text-xs text-gray-600">Mua mới</p>
              <p className="font-bold text-gray-800">{formatVND(item.retailPrice)}</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-700">
            Phải thuê <b>{breakEven} lần</b> mới bằng tiền mua, chưa kể chỗ cất trong nhà.
          </p>
          {item.tier === "cao-cap" ? (
            <p className="mt-2 text-xs text-amber-800">
              Hội viên được giảm {MEMBERSHIP.premiumDiscount * 100}% cho đồ cao cấp.
            </p>
          ) : (
            <p className="mt-2 text-xs text-gray-500">Đồ phổ thông: dùng lượt thuê trong gói Hội viên.</p>
          )}
        </section>

        <div className="sticky bottom-[57px] mt-auto border-t border-gray-200 bg-white p-3">
          <RentSheet itemIds={[item.id]} />
        </div>
      </main>
    </>
  );
}
