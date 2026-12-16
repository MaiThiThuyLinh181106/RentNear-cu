"use client";

import { useState } from "react";
import { FAULT_REASONS, reportFault, type FaultReason } from "@/lib/stores/ops-store";

/**
 * Khách báo lỗi ngăn tủ (không mở, kẹt cửa, bẩn…). Ngăn bị khoá ngay để không ai thuê phải,
 * và hiện ở tab Bảo trì của trang quản trị cho tới khi nhân viên sửa xong.
 */
export function FaultReport({
  stationId,
  lockerIds,
  by,
  dark = false,
}: {
  stationId: string;
  lockerIds: number[];
  by: string;
  dark?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [locker, setLocker] = useState(lockerIds[0]);
  const [reason, setReason] = useState<FaultReason>("wont_open");
  const [sent, setSent] = useState<number | null>(null);

  if (sent !== null) {
    return (
      <p className={`rounded-xl p-3 text-xs ${dark ? "bg-white/10 text-white" : "bg-amber-50 text-amber-900"}`}>
        Đã báo lỗi ngăn #{sent}. Ngăn này tạm khoá, đội vận hành sẽ đến kiểm tra. Nếu cần lấy hoặc trả đồ gấp, nhân viên sẽ gọi
        lại cho bạn.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`text-center text-xs underline ${dark ? "text-white/70" : "text-slate-500"}`}
      >
        Ngăn không mở hoặc bị kẹt? Báo lỗi ngăn tủ
      </button>
    );
  }

  return (
    <div className={`rounded-2xl border p-3 text-sm ${dark ? "border-white/20 bg-white/5" : "border-slate-200 bg-white"}`}>
      <p className="font-semibold">Báo lỗi ngăn tủ</p>
      {lockerIds.length > 1 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {lockerIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setLocker(id)}
              className={`rounded-full px-3 py-1 text-xs ring-1 ${
                locker === id ? "bg-brand-600 text-white ring-brand-600" : "ring-slate-300"
              }`}
            >
              Ngăn #{id}
            </button>
          ))}
        </div>
      ) : null}
      <div className="mt-2 space-y-1">
        {(Object.keys(FAULT_REASONS) as FaultReason[]).map((r) => (
          <label key={r} className="flex items-center gap-2 text-xs">
            <input type="radio" name="fault" checked={reason === r} onChange={() => setReason(r)} className="accent-brand-600" />
            {FAULT_REASONS[r]}
          </label>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="flex-1 rounded-full border border-slate-300 py-2 text-xs">
          Huỷ
        </button>
        <button
          type="button"
          onClick={() => {
            reportFault(stationId, locker, reason, by);
            setSent(locker);
          }}
          className="flex-1 rounded-full bg-brand-600 py-2 text-xs font-semibold text-white"
        >
          Gửi báo lỗi
        </button>
      </div>
    </div>
  );
}
