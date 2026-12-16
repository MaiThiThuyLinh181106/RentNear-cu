"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createPortal } from "react-dom";
import { formatVND } from "@/data/catalog";
import { available, quoteFor, setDraft, useDemo, useHydrated } from "@/lib/stores/demo-store";
import { MAX_DAYS } from "@/lib/pricing";
import { ItemPhoto } from "@/components/ui/ItemPhoto";

/**
 * Nút "Thuê ngay" + bảng chọn số ngày và xem giá (bước 1 của quy trình thuê).
 * Dùng cho trang chi tiết món đồ và trang combo.
 */
export function RentSheet({ itemIds, comboId = null }: { itemIds: string[]; comboId?: string | null }) {
  const router = useRouter();
  const state = useDemo();
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState(1);
  const [now, setNow] = useState(0);

  const soldOut = hydrated ? itemIds.filter((id) => available(state, id) < 1) : [];
  const q = open ? quoteFor(state, { itemIds, days, comboId }, now) : null;

  function openSheet() {
    setNow(Date.now());
    setOpen(true);
  }

  function next() {
    setDraft({ itemIds, days, comboId });
    router.push("/checkout");
  }

  return (
    <>
      <button
        type="button"
        onClick={openSheet}
        disabled={soldOut.length > 0}
        className="w-full rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700 disabled:bg-gray-300"
      >
        {soldOut.length > 0 ? "Đã hết tại trạm – bạn đang thuê" : comboId ? "Thuê combo" : "Thuê ngay"}
      </button>

      {open && q
        ? createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-label="Đặt thuê"
            className="animate-slide-up w-full max-w-[430px] rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-gray-200" />
            <h2 className="text-lg font-semibold">Đặt thuê</h2>

            <div className="mt-4 flex items-center justify-between">
              <div>
                <p className="font-medium">Số ngày thuê</p>
                <p className="text-xs text-gray-500">Tính từ lúc bạn lấy đồ ở tủ</p>
              </div>
              <div className="flex items-center gap-3">
                <StepButton label="Bớt 1 ngày" disabled={days <= 1} onClick={() => setDays((d) => d - 1)}>
                  −
                </StepButton>
                <span className="w-6 text-center text-lg font-semibold">{days}</span>
                <StepButton label="Thêm 1 ngày" disabled={days >= MAX_DAYS} onClick={() => setDays((d) => d + 1)}>
                  +
                </StepButton>
              </div>
            </div>

            <ul className="mt-4 divide-y divide-gray-100 rounded-2xl bg-gray-50 px-3">
              {q.lines.map((line) => (
                <li key={line.item.id} className="flex items-center gap-3 py-3">
                  <ItemPhoto item={line.item} size={44} className="size-11 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{line.item.name}</p>
                    <p className="text-xs text-gray-500">
                      {formatVND(line.item.pricePerDay)} × {days} ngày
                      {line.notes.length ? ` · ${line.notes.join(" · ")}` : ""}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-semibold">{formatVND(line.price)}</p>
                    {line.discount > 0 ? <p className="text-xs text-gray-400 line-through">{formatVND(line.base)}</p> : null}
                  </div>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-1 text-sm">
              <Row label="Tiền thuê" value={formatVND(q.rentTotal)} />
              <Row label="Tiền cọc (hoàn khi trả đồ)" value={formatVND(q.depositTotal)} />
              <div className="flex justify-between border-t border-gray-100 pt-2 text-base font-semibold">
                <dt>Thanh toán</dt>
                <dd className="text-brand-600">{formatVND(q.payTotal)}</dd>
              </div>
            </dl>

            {q.perks.length ? (
              <ul className="mt-3 space-y-1 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                {q.perks.map((p) => (
                  <li key={p}>🎁 {p}</li>
                ))}
              </ul>
            ) : null}

            <button
              type="button"
              onClick={next}
              className="mt-5 w-full rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700"
            >
              Tiếp tục thanh toán
            </button>
          </div>
        </div>,
            document.body,
          )
        : null}
    </>
  );
}

function StepButton({
  children,
  label,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-full border border-gray-300 text-xl leading-none disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-gray-600">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
