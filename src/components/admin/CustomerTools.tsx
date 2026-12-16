"use client";

import { useEffect } from "react";
import { getItem } from "@/data/catalog";
import { formatPhone } from "@/lib/stores/auth-store";
import type { Photo } from "@/lib/stores/demo-store";
import { ItemPhoto } from "@/components/ui/ItemPhoto";

/** Gọi, nhắn tin SMS hoặc mở Zalo tới số của khách. */
export function ContactButtons({ phone, message, className = "" }: { phone: string; message?: string; className?: string }) {
  const sms = `sms:${phone}${message ? `?body=${encodeURIComponent(message)}` : ""}`;
  const base = "rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1";
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <a href={`tel:${phone}`} className={`${base} bg-emerald-50 text-emerald-700 ring-emerald-200`}>
        📞 Gọi {formatPhone(phone)}
      </a>
      <a href={sms} className={`${base} bg-slate-50 text-slate-700 ring-slate-200`}>
        💬 Nhắn tin
      </a>
      <a href={`https://zalo.me/${phone}`} target="_blank" rel="noreferrer" className={`${base} bg-blue-50 text-blue-700 ring-blue-200`}>
        Zalo
      </a>
    </div>
  );
}

/** Ảnh tình trạng đồ: ảnh khách chụp thật, hoặc ảnh minh hoạ của món khi khách dùng ảnh mẫu. */
export function PhotoThumb({ photo, itemId, size = 64, className = "" }: { photo: Photo | undefined; itemId: string; size?: number; className?: string }) {
  const item = getItem(itemId);
  if (photo && photo !== "sample") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt="Ảnh khách chụp" className={`object-cover ${className}`} style={{ width: size, height: size }} />;
  }
  return item ? <ItemPhoto item={item} size={size} className={className} /> : null;
}

export type ViewerData = {
  title: string;
  itemId: string;
  pickupPhoto?: Photo;
  returnPhoto?: Photo;
  idCard?: string | null;
  customerName?: string;
  customerPhone?: string;
  note?: string;
  message?: string;
};

/** Xem lớn ảnh lúc nhận, lúc trả (và CCCD nếu có), kèm nút liên hệ khách. */
export function PhotoViewer({ data, onClose }: { data: ViewerData; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const shots: { label: string; photo: Photo | undefined; id?: boolean }[] = [
    { label: "Lúc nhận", photo: data.pickupPhoto },
    { label: "Lúc trả", photo: data.returnPhoto },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={data.title}>
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-4 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold">{data.title}</h3>
            {data.customerName ? (
              <p className="text-xs text-slate-500">
                {data.customerName}
                {data.customerPhone ? ` · ${formatPhone(data.customerPhone)}` : ""}
              </p>
            ) : null}
          </div>
          <button type="button" onClick={onClose} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-600">
            Đóng
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          {shots.map((s) => (
            <figure key={s.label} className="min-w-0">
              {s.photo ? (
                <PhotoThumb photo={s.photo} itemId={data.itemId} size={400} className="aspect-square h-auto! w-full! rounded-xl" />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-400">Chưa có ảnh</div>
              )}
              <figcaption className="mt-1 text-center text-xs text-slate-500">
                {s.label}
                {s.photo === "sample" ? " (khách dùng ảnh mẫu)" : ""}
              </figcaption>
            </figure>
          ))}
        </div>

        {data.idCard ? (
          <figure className="mt-3">
            {data.idCard === "sample" ? (
              <div className="flex h-28 w-full items-center justify-center rounded-xl bg-gradient-to-br from-sky-100 to-cyan-50 text-sm text-slate-500 ring-1 ring-slate-200">
                🪪 CCCD mẫu (bản demo)
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.idCard} alt="Ảnh CCCD của khách" className="max-h-56 w-full rounded-xl object-contain ring-1 ring-slate-200" />
            )}
            <figcaption className="mt-1 text-center text-xs text-slate-500">CCCD khách chụp khi thuê món trên 1 triệu</figcaption>
          </figure>
        ) : null}

        {data.note ? <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{data.note}</p> : null}

        {data.customerPhone ? (
          <div className="mt-3">
            <p className="text-xs font-medium text-slate-500">Liên hệ khách</p>
            <ContactButtons phone={data.customerPhone} message={data.message} className="mt-1.5" />
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-400">Đơn mẫu, không có số điện thoại để liên hệ.</p>
        )}
      </div>
    </div>
  );
}
