import type { Metadata } from "next";
import { getItem, items, STATION } from "@/lib/catalog";
import { initialLockers, type LockerSlot } from "@/lib/lockers";

export const metadata: Metadata = { title: "RentNear – Quản trị trạm" };

const statusStyle: Record<LockerSlot["status"], string> = {
  empty: "border-gray-200 bg-gray-50 text-gray-400",
  stocked: "border-brand-500 bg-brand-50 text-brand-700",
  reserved: "border-amber-400 bg-amber-50 text-amber-800",
  maintenance: "border-red-300 bg-red-50 text-red-700",
};

const statusLabel: Record<LockerSlot["status"], string> = {
  empty: "Trống",
  stocked: "Có đồ",
  reserved: "Đang thuê",
  maintenance: "Bảo trì",
};

export default function AdminPage() {
  // Tạm thời hiển thị trạng thái ban đầu; bước sau sẽ đọc từ database theo thời gian thực.
  const lockers = initialLockers();
  const stocked = lockers.filter((l) => l.status === "stocked").length;
  const totalStock = items.reduce((sum, i) => sum + i.stock, 0);

  return (
    <div className="min-h-dvh bg-gray-100 p-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Bảng điều khiển quản trị · DEMO</p>
          <h1 className="text-2xl font-bold">{STATION.name}</h1>
          <p className="text-sm text-gray-600">{STATION.location}</p>
        </div>
        <div className="flex gap-3">
          <Stat label="Ngăn tủ" value={lockers.length} />
          <Stat label="Ngăn có đồ" value={stocked} />
          <Stat label="Món đồ" value={totalStock} />
          <Stat label="Đang thuê" value={0} />
        </div>
      </header>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Tủ thông minh</h2>
          <div className="flex gap-3 text-xs">
            {(Object.keys(statusLabel) as LockerSlot["status"][]).map((s) => (
              <span key={s} className={`rounded border px-2 py-0.5 ${statusStyle[s]}`}>
                {statusLabel[s]}
              </span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10">
          {lockers.map((locker) => {
            const item = locker.itemId ? getItem(locker.itemId) : undefined;
            return (
              <div
                key={locker.id}
                className={`flex flex-col items-center justify-center rounded-lg border-2 p-2 text-center ${statusStyle[locker.status]} ${
                  locker.size === "L" ? "min-h-28" : locker.size === "M" ? "min-h-20" : "min-h-14"
                }`}
                title={item?.name ?? "Trống"}
              >
                <span className="text-[10px] font-semibold">
                  #{locker.id} · {locker.size}
                </span>
                <span className="text-2xl" aria-hidden>
                  {item?.emoji ?? ""}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-white px-4 py-2 text-center shadow-sm">
      <p className="text-xl font-bold">{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
    </div>
  );
}
