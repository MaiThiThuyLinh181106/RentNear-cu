"use client";

import { useEffect, useRef, useState } from "react";
import { formatVND, getItem, getStation } from "@/lib/catalog";
import { confirmPickup, confirmReturn, METHOD_LABEL, orderStationId, type Order, type Photo } from "@/lib/demo-store";
import { initialLockers } from "@/lib/lockers";
import { FullScreen } from "./Overlay";
import { ItemPhoto } from "@/components/ItemPhoto";
import { FaultReport } from "./FaultReport";

type Mode = "pickup" | "return";
type Step = "scan" | "verifying" | "open" | "photo" | "closing" | "done";

/**
 * Bước 3: quét QR trên tủ → máy chủ xác thực → mở đúng ngăn → chụp ảnh tình trạng → đóng tủ.
 * Dùng cho cả lúc lấy đồ và lúc trả đồ (trả đồ thì hoàn cọc ở cuối).
 */
export function LockerFlow({
  order,
  mode,
  onClose,
  scanned = false,
}: {
  order: Order;
  mode: Mode;
  onClose: () => void;
  /** true khi khách vừa quét mã QR thật trên ngăn tủ: bỏ qua màn quét giả lập. */
  scanned?: boolean;
}) {
  const [step, setStep] = useState<Step>(scanned ? "verifying" : "scan");
  const [photo, setPhoto] = useState<Photo>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lockerIds = order.lines.map((l) => l.lockerId);
  const names = order.lines.map((l) => getItem(l.itemId)?.name).join(", ");

  useEffect(() => {
    if (step !== "verifying") return;
    const t = window.setTimeout(() => setStep("open"), 1400);
    return () => window.clearTimeout(t);
  }, [step]);

  function scan() {
    setStep("verifying");
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhoto(await shrinkImage(file));
  }

  function closeLocker() {
    setStep("closing");
    window.setTimeout(() => {
      if (mode === "pickup") confirmPickup(order.id, photo ?? "sample");
      else confirmReturn(order.id, photo ?? "sample");
      setStep("done");
    }, 1500);
  }

  const title = mode === "pickup" ? "Lấy đồ" : "Trả đồ";

  return (
    <FullScreen dark={step === "scan" || step === "verifying"}>
      <header className="flex h-12 shrink-0 items-center gap-2 px-4">
        <button type="button" onClick={onClose} className="text-sm opacity-80" disabled={step === "closing"}>
          {step === "done" ? "Xong" : "Đóng"}
        </button>
        <p className="flex-1 text-center font-semibold">
          {title} · đơn {order.code}
        </p>
        <span className="w-8" />
      </header>

      {step === "scan" || step === "verifying" ? (
        <div className="flex flex-1 flex-col items-center px-6 pb-8">
          <p className="mt-2 text-center text-sm text-white/80">
            Hướng camera vào mã QR dán trên tủ RentNear {getStation(orderStationId(order)).name}
          </p>
          <div className="relative mt-6 aspect-square w-full max-w-72 overflow-hidden rounded-3xl bg-gray-800">
            <FakeQr />
            <span className="absolute left-3 top-3 size-10 rounded-tl-2xl border-l-4 border-t-4 border-brand-500" />
            <span className="absolute right-3 top-3 size-10 rounded-tr-2xl border-r-4 border-t-4 border-brand-500" />
            <span className="absolute bottom-3 left-3 size-10 rounded-bl-2xl border-b-4 border-l-4 border-brand-500" />
            <span className="absolute bottom-3 right-3 size-10 rounded-br-2xl border-b-4 border-r-4 border-brand-500" />
            {step === "scan" ? (
              <span className="animate-scan-line absolute inset-x-6 h-0.5 bg-brand-500 shadow-[0_0_12px_2px_rgba(34,211,238,0.9)]" />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 text-sm">
                <span className="size-8 animate-spin rounded-full border-4 border-white/30 border-t-white" />
                Đang xác thực đơn với máy chủ…
              </div>
            )}
          </div>
          <p className="mt-6 text-center text-xs text-white/60">
            Bản demo không bật camera. Bấm nút bên dưới để mô phỏng việc quét mã trên tủ.
          </p>
          <button
            type="button"
            onClick={scan}
            disabled={step === "verifying"}
            className="mt-auto w-full rounded-full bg-brand-600 py-3 font-semibold text-white disabled:opacity-60"
          >
            📷 Quét mã QR trên tủ
          </button>
        </div>
      ) : null}

      {step === "open" || step === "photo" || step === "closing" ? (
        <div className="flex flex-1 flex-col gap-4 p-4">
          <div className="rounded-2xl bg-brand-50 p-4 text-center">
            <p className="text-sm text-brand-700">Đã mở khóa</p>
            <p className="text-2xl font-bold text-brand-700">Ngăn #{lockerIds.join(", #")}</p>
            <p className="mt-1 text-sm text-gray-600">
              {mode === "pickup" ? `Lấy ${names} ra khỏi ngăn.` : `Đặt ${names} vào lại ngăn.`}
            </p>
          </div>

          <LockerWall open={lockerIds} />

          <FaultReport stationId={orderStationId(order)} lockerIds={lockerIds} by={`Khách · đơn ${order.code}`} />

          <div className="rounded-2xl border border-gray-200 p-4">
            <p className="font-semibold">Chụp ảnh tình trạng đồ</p>
            <p className="mt-1 text-xs text-gray-500">
              {mode === "pickup"
                ? "Ảnh lúc nhận là căn cứ nếu đồ có vết xước, hư hỏng từ trước."
                : "Ảnh lúc trả giúp hệ thống xác nhận đồ còn nguyên vẹn để hoàn cọc."}
            </p>
            {photo ? (
              <div className="mt-3 flex items-center gap-3">
                {photo === "sample" ? (
                  <ItemPhoto item={getItem(order.lines[0].itemId)!} size={64} className="size-16 rounded-xl" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt="Ảnh tình trạng đồ" className="size-16 rounded-xl object-cover" />
                )}
                <p className="flex-1 text-sm text-brand-700">✓ Đã lưu ảnh</p>
              </div>
            ) : (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex-1 rounded-full border border-brand-600 py-2 text-sm font-semibold text-brand-700"
                >
                  Chụp ảnh
                </button>
                <button
                  type="button"
                  onClick={() => setPhoto("sample")}
                  className="flex-1 rounded-full border border-gray-300 py-2 text-sm text-gray-600"
                >
                  Dùng ảnh mẫu
                </button>
                <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={closeLocker}
            disabled={!photo || step === "closing"}
            className="mt-auto w-full rounded-full bg-brand-600 py-3 font-semibold text-white disabled:opacity-50"
          >
            {step === "closing"
              ? mode === "pickup"
                ? "Đang ghi nhận…"
                : "Đang kiểm tra đồ trả…"
              : "Tôi đã đóng cửa tủ"}
          </button>
        </div>
      ) : null}

      {step === "done" ? (
        <div className="flex flex-1 flex-col items-center gap-4 p-6 text-center">
          <span className="animate-pop-in mt-10 flex size-20 items-center justify-center rounded-full bg-brand-600 text-4xl text-white">
            ✓
          </span>
          {mode === "pickup" ? (
            <>
              <p className="text-lg font-semibold">Lấy đồ thành công</p>
              <p className="text-sm text-gray-600">
                Chúc bạn dùng đồ vui vẻ. Hạn trả là {order.days} ngày kể từ bây giờ, RentNear sẽ nhắc bạn qua Zalo OA trước hạn.
              </p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold">Trả đồ thành công</p>
              <p className="text-sm text-gray-600">
                Đồ đã về tủ và được ghi nhận nguyên vẹn. Đã hoàn cọc <b>{formatVND(order.depositTotal)}</b> về{" "}
                {METHOD_LABEL[order.method]}.
              </p>
            </>
          )}
          <button type="button" onClick={onClose} className="mt-auto w-full rounded-full bg-brand-600 py-3 font-semibold text-white">
            Xong
          </button>
        </div>
      ) : null}
    </FullScreen>
  );
}

/** Mô phỏng mặt tủ 40 ngăn, ngăn đang mở sáng lên. */
function LockerWall({ open }: { open: number[] }) {
  const lockers = initialLockers();
  return (
    <div className="grid grid-cols-8 gap-1 rounded-2xl bg-gray-200 p-2">
      {lockers.map((l) => {
        const isOpen = open.includes(l.id);
        return (
          <div
            key={l.id}
            className={`flex items-center justify-center rounded text-[9px] font-semibold ${
              l.size === "L" ? "h-10" : l.size === "M" ? "h-7" : "h-5"
            } ${isOpen ? "animate-pop-in bg-brand-500 text-white ring-2 ring-brand-700" : "bg-white text-gray-400"}`}
          >
            {l.id}
          </div>
        );
      })}
    </div>
  );
}

/** Hình QR trang trí cho khung quét (không mã hóa dữ liệu thật). */
function FakeQr() {
  const cells = Array.from({ length: 21 * 21 }, (_, i) => {
    const x = i % 21;
    const y = Math.floor(i / 21);
    const finder = (cx: number, cy: number) => {
      const dx = x - cx;
      const dy = y - cy;
      if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return null;
      return dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
    };
    const f = finder(0, 0) ?? finder(14, 0) ?? finder(0, 14);
    if (f !== null) return f;
    return (x * 7 + y * 13 + x * y) % 3 === 0;
  });
  return (
    <div className="absolute inset-10 grid grid-cols-[repeat(21,1fr)] rounded-lg bg-white p-2 opacity-90">
      {cells.map((on, i) => (
        <span key={i} className={on ? "bg-gray-900" : ""} />
      ))}
    </div>
  );
}

/** Thu nhỏ ảnh chụp để lưu gọn trong trình duyệt. */
function shrinkImage(file: File, max = 360): Promise<string> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.6));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve("sample");
    };
    img.src = url;
  });
}
