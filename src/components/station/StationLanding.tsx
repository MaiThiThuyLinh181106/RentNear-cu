"use client";

import Link from "next/link";
import { useEffect } from "react";
import { getStation, items } from "@/data/catalog";
import { available, setStation, useDemo, useHydrated } from "@/lib/stores/demo-store";
import { ClockIcon, MapPinIcon, ShieldIcon } from "@/components/ui/Icons";

/** Trang của một trạm (mã QR ở sảnh): chọn trạm đó làm trạm của người dùng rồi mời thuê. */
export function StationLanding({ stationId }: { stationId: string }) {
  const state = useDemo();
  const hydrated = useHydrated();
  const station = getStation(stationId);

  useEffect(() => {
    if (hydrated && state.stationId !== stationId) setStation(stationId);
  }, [hydrated, state.stationId, stationId]);

  const free = hydrated ? items.reduce((n, i) => n + available(state, i.id, stationId), 0) : null;

  return (
    <main className="flex flex-1 flex-col gap-4 p-4">
      <section className="rounded-2xl bg-gradient-to-br from-brand-700 to-brand-500 p-5 text-white shadow-md">
        <p className="text-xs uppercase tracking-wide text-white/75">Chào mừng tới trạm RentNear</p>
        <h2 className="mt-1 text-2xl font-bold">{station.name}</h2>
        <p className="mt-1 text-sm text-white/85">{station.address}</p>
      </section>

      <section className="divide-y divide-slate-100 rounded-2xl bg-white shadow-sm ring-1 ring-slate-100">
        <Row icon={<MapPinIcon className="size-5" />} title="Vị trí tủ" text={station.spot} />
        <Row icon={<ClockIcon className="size-5" />} title="Giờ mở cửa" text="24/7, lấy và trả đồ bất cứ lúc nào" />
        <Row
          icon={<ShieldIcon className="size-5" />}
          title="Đồ sẵn trong tủ"
          text={free === null ? "Đang tải…" : `${free} món, đã vệ sinh và niêm phong`}
        />
      </section>

      <Link href="/" className="rounded-full bg-brand-700 py-3 text-center font-semibold text-white">
        Xem đồ và thuê ngay
      </Link>
      <Link href="/tram" className="text-center text-sm text-brand-700 underline">
        Xem các trạm khác trên bản đồ
      </Link>
    </main>
  );
}

function Row({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex items-start gap-3 p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">{icon}</span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-sm text-slate-600">{text}</p>
      </div>
    </div>
  );
}
