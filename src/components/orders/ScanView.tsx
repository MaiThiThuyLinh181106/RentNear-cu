"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatVND, getItem, getStation } from "@/data/catalog";
import { setStation, STATUS_LABEL, useDemo, useHydrated, type Order } from "@/lib/stores/demo-store";
import { stationSlots } from "@/lib/station";
import { useOps } from "@/lib/stores/ops-store";
import { LockerFlow } from "@/components/orders/LockerFlow";
import { RentSheet } from "@/components/rent/RentSheet";
import { ItemPhoto } from "@/components/ui/ItemPhoto";
import { FaultReport } from "@/components/orders/FaultReport";

/**
 * Bước 5: màn hình khi khách quét mã QR in trên một ngăn tủ.
 * Nếu ngăn đang giữ đồ cho đơn của khách thì mở tủ lấy đồ; nếu khách đang thuê
 * món của ngăn này thì mở tủ trả đồ; còn lại thì cho thuê ngay món trong ngăn.
 */
export function ScanView({ lockerId, stationId }: { lockerId: number; stationId?: string }) {
  const state = useDemo();
  useOps(); // vẽ lại khi ngăn bị khoá hoặc mở khoá
  const hydrated = useHydrated();
  const station = getStation(stationId ?? state.stationId);

  // Quét mã của trạm nào thì trạm đó thành trạm của người dùng (để thuê ngay tại đây).
  useEffect(() => {
    if (stationId && hydrated && state.stationId !== stationId) setStation(stationId);
  }, [stationId, hydrated, state.stationId]);
  const [flow, setFlow] = useState<{ order: Order; mode: "pickup" | "return" } | null>(null);
  const [finished, setFinished] = useState(false);

  if (!hydrated) return <div className="flex-1" />;

  const slot = stationSlots(state, station.id).find((s) => s.id === lockerId);
  if (!slot) return null;
  const item = slot.itemId ? getItem(slot.itemId) : undefined;
  const order = slot.order;

  return (
    <main className="flex flex-1 flex-col gap-4 p-4">
      <section className="rounded-2xl bg-white p-4 text-center shadow-sm">
        <p className="text-xs text-slate-500">Trạm {station.name}</p>
        <p className="mt-1 text-3xl font-bold text-brand-700">Ngăn #{slot.id}</p>
        <p className="text-xs text-gray-500">Cỡ {slot.size}</p>
        {item ? (
          <ItemPhoto item={item} size={160} eager className="mx-auto mt-3 size-40 rounded-2xl" />
        ) : (
          <p className="mt-3 text-6xl" aria-hidden>
            🗄️
          </p>
        )}
        <p className="mt-2 font-semibold">{item?.name ?? "Ngăn đang trống"}</p>
      </section>

      {order && order.status === "paid" ? (
        <Action
          tone="amber"
          title={`Đơn ${order.code} của bạn đang chờ ở ngăn này`}
          text="Đơn đã thanh toán. Bấm nút bên dưới để tủ mở khóa, lấy đồ ra và chụp ảnh tình trạng."
          button="Mở ngăn lấy đồ"
          onClick={() => setFlow({ order, mode: "pickup" })}
        />
      ) : null}

      {order && order.status === "picked_up" ? (
        <Action
          tone="sky"
          title={`Bạn đang thuê món của ngăn này (đơn ${order.code})`}
          text={`Đặt đồ vào lại ngăn để trả. Cọc ${formatVND(order.depositTotal)} được hoàn ngay khi tủ ghi nhận.`}
          button="Mở ngăn trả đồ"
          onClick={() => setFlow({ order, mode: "return" })}
        />
      ) : null}

      {!order && slot.blockedReason ? (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <p className="font-semibold">Ngăn này đang tạm khoá</p>
          <p className="mt-1">{slot.blockedReason}. Bạn có thể thuê món khác hoặc cùng món ở ngăn khác của trạm.</p>
          <Link href="/" className="mt-2 block text-brand-700 underline">
            Xem đồ đang có ở trạm
          </Link>
        </section>
      ) : null}

      {!order && item && !slot.blockedReason ? (
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="font-semibold">Món này đang có sẵn trong tủ</p>
          <p className="mt-1 text-sm text-gray-600">
            {formatVND(item.pricePerDay)}/ngày · cọc {formatVND(item.deposit)}. Thanh toán xong là mở tủ lấy luôn.
          </p>
          <div className="mt-3">
            <RentSheet itemIds={[item.id]} />
          </div>
          <Link href={`/item/${item.id}`} className="mt-2 block text-center text-sm text-brand-700 underline">
            Xem chi tiết món đồ
          </Link>
        </section>
      ) : null}

      {!order && !item ? (
        <section className="rounded-2xl bg-white p-4 text-center text-sm text-gray-600 shadow-sm">
          Ngăn này chưa có đồ. <Link href="/" className="text-brand-700 underline">Xem đồ đang có ở trạm</Link>
        </section>
      ) : null}

      {finished ? (
        <Link href="/orders" className="rounded-full border border-brand-600 py-2.5 text-center text-sm font-semibold text-brand-700">
          Xem đơn thuê của bạn
        </Link>
      ) : null}

      {order && order.status !== "paid" && order.status !== "picked_up" ? (
        <p className="text-center text-xs text-gray-500">Trạng thái đơn: {STATUS_LABEL[order.status]}</p>
      ) : null}

      {!slot.blockedReason ? <FaultReport stationId={station.id} lockerIds={[slot.id]} by="Khách quét mã trên ngăn" /> : null}

      <p className="mt-auto text-center text-[11px] text-gray-400">
        Bạn vào trang này bằng cách quét mã QR dán trên ngăn tủ. Bản demo không có tủ thật nên việc mở khóa là mô phỏng.
      </p>

      {flow ? (
        <LockerFlow
          order={flow.order}
          mode={flow.mode}
          scanned
          onClose={() => {
            setFlow(null);
            setFinished(true);
          }}
        />
      ) : null}
    </main>
  );
}

function Action({
  tone,
  title,
  text,
  button,
  onClick,
}: {
  tone: "amber" | "sky";
  title: string;
  text: string;
  button: string;
  onClick: () => void;
}) {
  const box = tone === "amber" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-sky-200 bg-sky-50 text-sky-900";
  return (
    <section className={`rounded-2xl border p-4 ${box}`}>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-sm">{text}</p>
      <button type="button" onClick={onClick} className="mt-3 w-full rounded-full bg-brand-600 py-3 font-semibold text-white">
        🔓 {button}
      </button>
    </section>
  );
}
