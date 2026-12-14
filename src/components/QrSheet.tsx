"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { getItem, STATION } from "@/lib/catalog";
import { initialLockers } from "@/lib/lockers";

type Card = { id: number; size: string; label: string; url: string; svg: string };

/**
 * Bước 5: trang in mã QR. Một mã lớn cho cả trạm (mở app) và một mã cho từng ngăn tủ
 * (mở trang /tu/số-ngăn để lấy hoặc trả đồ). Mã trỏ về đúng tên miền đang mở trang này,
 * nên bản xem thử và link chính đều in được.
 */
export function QrSheet() {
  const [station, setStation] = useState<{ url: string; svg: string } | null>(null);
  const [cards, setCards] = useState<Card[]>([]);

  useEffect(() => {
    const origin = window.location.origin;
    const opts = { type: "svg" as const, margin: 1, errorCorrectionLevel: "M" as const, color: { dark: "#3b0a1f", light: "#ffffff" } };
    let cancelled = false;

    Promise.all([
      QRCode.toString(`${origin}/`, opts).then((svg) => ({ url: `${origin}/`, svg })),
      Promise.all(
        initialLockers().map(async (l) => {
          const url = `${origin}/tu/${l.id}`;
          const item = l.itemId ? getItem(l.itemId) : undefined;
          return { id: l.id, size: l.size, label: item ? `${item.emoji} ${item.name}` : "Ngăn trống", url, svg: await QRCode.toString(url, opts) };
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
  }, []);

  return (
    <div className="min-h-dvh bg-gray-100 p-4 print:bg-white print:p-0 sm:p-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <p className="text-sm text-gray-500">Bảng điều khiển vận hành · DEMO</p>
          <h1 className="text-2xl font-bold">In mã QR cho {STATION.name}</h1>
          <p className="text-sm text-gray-600">
            Dán mã trạm ở sảnh, dán mã từng ngăn lên cửa ngăn. Khách quét bằng camera điện thoại là mở đúng trang.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin" className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm">
            ← Quản trị
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
          >
            🖨️ In trang này
          </button>
        </div>
      </header>

      {!station ? (
        <p className="py-10 text-center text-sm text-gray-500">Đang tạo mã QR…</p>
      ) : (
        <>
          <section className="mb-6 flex flex-col items-center rounded-2xl border-2 border-brand-500 bg-white p-6 text-center print:mb-0 print:break-after-page print:rounded-none print:border-0">
            <p className="text-2xl font-bold text-brand-700">RentNear</p>
            <p className="text-sm text-gray-600">Cần là có – ngay trong khu nhà bạn</p>
            <div className="my-4 w-56" dangerouslySetInnerHTML={{ __html: station.svg }} />
            <p className="font-semibold">Quét để thuê đồ tại {STATION.name}</p>
            <p className="text-xs text-gray-500">{STATION.location} · mở 24/7</p>
            <p className="mt-2 break-all text-[10px] text-gray-400">{station.url}</p>
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5 print:grid-cols-4 print:gap-2">
            {cards.map((c) => (
              <div
                key={c.id}
                className="flex break-inside-avoid flex-col items-center rounded-xl border border-gray-300 bg-white p-3 text-center"
              >
                <p className="text-xs font-semibold text-brand-700">RentNear</p>
                <p className="text-xl font-bold">Ngăn #{c.id}</p>
                <div className="my-2 w-28" dangerouslySetInnerHTML={{ __html: c.svg }} />
                <p className="text-[11px] text-gray-600">
                  Cỡ {c.size} · {c.label}
                </p>
                <p className="text-[10px] text-gray-400">Quét để lấy hoặc trả đồ</p>
              </div>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
