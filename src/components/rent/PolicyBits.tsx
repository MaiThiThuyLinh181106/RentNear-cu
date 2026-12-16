"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { formatVND, getItem } from "@/data/catalog";
import { giveConsent, saveIdCard } from "@/lib/stores/auth-store";
import { CLAIM_LABEL, formatTime, METHOD_LABEL, payClaim, unpaidClaims, type DemoState, type PayMethod } from "@/lib/stores/demo-store";
import { shrinkImage } from "@/lib/image";

/** Chụp CCCD (giả lập) khi thuê món có giá trị trên 1 triệu. Ảnh chỉ lưu trên trình duyệt này. */
export function IdCardStep() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    saveIdCard(await shrinkImage(file, 480));
    setBusy(false);
  }

  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
      <p className="font-semibold text-amber-950">🪪 Xác minh CCCD cho món trên 1 triệu</p>
      <p className="mt-1 text-xs text-amber-900">
        Chụp mặt trước căn cước công dân một lần cho tài khoản. RentNear chỉ dùng ảnh để liên hệ bồi thường khi có hỏng, mất đồ.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="flex-1 rounded-full bg-amber-600 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Đang lưu…" : "Chụp CCCD"}
        </button>
        <button type="button" onClick={() => saveIdCard("sample")} className="flex-1 rounded-full border border-amber-400 bg-white py-2 text-sm text-amber-900">
          Dùng ảnh mẫu
        </button>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
      </div>
      <p className="mt-2 text-[11px] text-amber-800/80">Bản demo: ảnh chỉ lưu trên trình duyệt này, không gửi đi đâu.</p>
    </div>
  );
}

/** Tài khoản tạo trước khi có điều khoản: đồng ý ngay ở bước thanh toán. */
export function ConsentStep() {
  const [checked, setChecked] = useState(false);
  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4">
      <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-brand-600" />
        <span>
          Tôi đồng ý bồi thường khi làm hỏng, mất đồ theo{" "}
          <Link href="/chinh-sach" className="font-semibold text-brand-700 underline">
            bảng phí của RentNear
          </Link>
          , và đồng ý cho RentNear lưu số điện thoại, ảnh CCCD chỉ để liên hệ bồi thường (Nghị định 13/2023/NĐ-CP).
        </span>
      </label>
      <button
        type="button"
        disabled={!checked}
        onClick={giveConsent}
        className="mt-3 w-full rounded-full bg-brand-600 py-2 text-sm font-semibold text-white disabled:opacity-50"
      >
        Xác nhận đồng ý
      </button>
    </div>
  );
}

/** Các khoản bồi thường của khách: chờ thanh toán, đã thanh toán, được miễn. */
export function ClaimsPanel({ state, compact = false }: { state: DemoState; compact?: boolean }) {
  const [message, setMessage] = useState<string | null>(null);
  const unpaid = unpaidClaims(state);
  const others = state.claims.filter((c) => !unpaid.includes(c));
  if (state.claims.length === 0 && !state.lockedAt) return null;
  const total = unpaid.reduce((n, c) => n + c.amount, 0);

  function pay(id: string, method: PayMethod) {
    const res = payClaim(id, method);
    setMessage(res.ok ? "Đã thanh toán khoản bồi thường. Cảm ơn bạn!" : (res.error ?? "Không thanh toán được."));
  }

  return (
    <section className={`rounded-2xl bg-white p-4 shadow-sm ${unpaid.length ? "ring-2 ring-rose-200" : ""}`}>
      {state.lockedAt ? (
        <p className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
          🔒 Tài khoản đang bị khoá vì {state.lockReason}. Thanh toán khoản bồi thường bên dưới để thuê tiếp.
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Bồi thường hỏng, mất đồ</h2>
        {unpaid.length ? <span className="text-sm font-semibold text-rose-600">{formatVND(total)}</span> : null}
      </div>
      {unpaid.length === 0 && !compact ? <p className="mt-1 text-xs text-gray-500">Bạn không còn khoản nào cần thanh toán.</p> : null}
      <ul className="mt-2 space-y-2">
        {unpaid.map((c) => (
          <li key={c.id} className="rounded-xl border border-rose-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {CLAIM_LABEL[c.kind]} · đơn {c.orderCode}
                  {c.itemId ? ` · ${getItem(c.itemId)?.name}` : ""}
                </p>
                <p className="text-xs text-gray-500">{c.note}</p>
              </div>
              <p className="shrink-0 font-semibold text-rose-600">{formatVND(c.amount)}</p>
            </div>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => pay(c.id, "wallet")} className="flex-1 rounded-full bg-brand-600 py-2 text-xs font-semibold text-white">
                Trả bằng Ví RentNear
              </button>
              <button type="button" onClick={() => pay(c.id, "zalopay")} className="flex-1 rounded-full bg-blue-600 py-2 text-xs font-semibold text-white">
                ZaloPay (giả lập)
              </button>
            </div>
          </li>
        ))}
      </ul>
      {!compact && others.length ? (
        <ul className="mt-3 space-y-1 border-t border-gray-100 pt-2 text-xs text-gray-500">
          {others.map((c) => (
            <li key={c.id}>
              {CLAIM_LABEL[c.kind]} · đơn {c.orderCode}:{" "}
              {c.waived
                ? "miễn phí nhờ gói bảo vệ"
                : c.paidAt
                  ? `${formatVND(c.amount)} đã trả lúc ${formatTime(c.paidAt)}${c.paidMethod ? ` qua ${METHOD_LABEL[c.paidMethod]}` : ""}`
                  : "không phát sinh phí"}
            </li>
          ))}
        </ul>
      ) : null}
      {message ? <p className="mt-2 rounded-xl bg-brand-50 p-2 text-xs text-brand-700">{message}</p> : null}
      <Link href="/chinh-sach" className="mt-2 block text-xs font-medium text-brand-700">
        Xem bảng phí và chính sách bồi thường ›
      </Link>
    </section>
  );
}
