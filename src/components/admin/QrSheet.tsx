"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState, useSyncExternalStore } from "react";
import { getItem, getStation, stations } from "@/data/catalog";
import { initialLockers } from "@/data/lockers";

const noopSubscribe = () => () => {};

type Card = { id: number; size: string; label: string; url: string; svg: string };

const QR_OPTS = {
  type: "svg" as const,
  margin: 1,
  errorCorrectionLevel: "M" as const,
  color: { dark: "#164e63", light: "#ffffff" },
};

/**
 * Trang in mã QR cho một trạm: một mã lớn dán ở sảnh (mở trang của trạm) và một mã cho
 * từng ngăn (mở trang lấy, trả hoặc thuê đồ ở ngăn đó). Mã trỏ về đúng tên miền đang mở
 * trang này, nên bản xem thử và link chính đều in được.
 */
export function QrSheet() {
  const search = useSyncExternalStore(
    noopSubscribe,
    () => window.location.search,
    () => "",
  );
  const [picked, setStationId] = useState<string | null>(null);
  // Trạm lấy từ ?tram=… khi mở từ trang quản trị, hoặc trạm vừa bấm chọn.
  const stationId = getStation(picked ?? new URLSearchParams(search).get("tram")).id;
  const [station, setStation] = useState<{ url: string; svg: string } | null>(null);
  const [cards, setCards] = useState<Card[]>([]);

  useEffect(() => {
    const origin = window.location.origin;
    let cancelled = false;
    const stationUrl = `${origin}/tram/${stationId}`;

    Promise.all([
      QRCode.toString(stationUrl, QR_OPTS).then((svg) => ({ url: stationUrl, svg })),
      Promise.all(
        initialLockers().map(async (l) => {
          const url = `${origin}/tram/${stationId}/tu/${l.id}`;
          const item = l.itemId ? getItem(l.itemId) : undefined;
          return {
            id: l.id,
            size: l.size,
            label: item ? `${item.emoji} ${item.name}` : "Ngăn trống",
            url,
            svg: await QRCode.toString(url, QR_OPTS),
          };
        }),
      ),
    ]).then(([st, list]) => {
      if (cancelled) return;
      setStation(st);
      setCards(list);
    });

    return () => {
      cancelled = true;
    };
  }, [stationId]);

  const info = getStation(stationId);

  return (
    <div className="min-h-dvh bg-slate-100 p-4 print:bg-white print:p-0 sm:p-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <p className="text-sm text-slate-500">Bảng điều khiển vận hành · DEMO</p>
          <h1 className="text-2xl font-bold">In mã QR cho trạm {info.name}</h1>
          <p className="text-sm text-slate-600">
            Dán mã trạm ở sảnh, dán mã từng ngăn lên cửa ngăn. Khách quét bằng camera điện thoại là mở đúng trang.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin" className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm">
            ← Quản trị
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white"
          >
            🖨️ In trang này
          </button>
        </div>
      </header>

      <nav className="mb-4 flex flex-wrap gap-2 print:hidden">
        {stations.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => {
              setStation(null);
              setStationId(st.id);
            }}
            className={`rounded-full px-4 py-2 text-sm font-medium ring-1 ${
              st.id === info.id ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-slate-700 ring-slate-200"
            }`}
          >
            {st.name}
          </button>
        ))}
      </nav>

      {!station ? (
        <p className="py-10 text-center text-sm text-slate-500">Đang tạo mã QR…</p>
      ) : (
        <>
          <section className="mb-6 flex flex-col items-center rounded-2xl border-2 border-brand-500 bg-white p-6 text-center print:mb-0 print:break-after-page print:rounded-none print:border-0">
            <p className="font-display text-2xl font-bold text-brand-700">RentNear</p>
            <p className="text-sm text-slate-600">Cần là có, ngay trong khu nhà bạn</p>
            <div className="my-4 w-56" dangerouslySetInnerHTML={{ __html: station.svg }} />
            <p className="font-semibold">Quét để thuê đồ tại trạm {info.name}</p>
            <p className="text-xs text-slate-500">{info.spot} · mở 24/7</p>
            <p className="mt-2 break-all text-[10px] text-slate-400">{station.url}</p>
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5 print:grid-cols-4 print:gap-2">
            {cards.map((c) => (
              <div
                key={c.id}
                className="flex break-inside-avoid flex-col items-center rounded-xl border border-slate-300 bg-white p-3 text-center"
              >
                <p className="text-xs font-semibold text-brand-700">RentNear · {info.name}</p>
                <p className="text-xl font-bold">Ngăn #{c.id}</p>
                <div className="my-2 w-28" dangerouslySetInnerHTML={{ __html: c.svg }} />
                <p className="text-[11px] text-slate-600">
                  Cỡ {c.size} · {c.label}
                </p>
                <p className="text-[10px] text-slate-400">Quét để lấy hoặc trả đồ</p>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
