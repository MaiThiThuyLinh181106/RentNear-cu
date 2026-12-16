"use client";

import { useState } from "react";
import { formatVND } from "@/data/catalog";
import { markIntroSeen, START_BALANCE, useDemo, useHydrated } from "@/lib/stores/demo-store";
import { FullScreen } from "@/components/ui/Overlay";

const STEPS = [
  {
    emoji: "🛒",
    title: "Chọn đồ và số ngày thuê",
    text: "Lều, máy chiếu, nồi lẩu, máy khoan… đều có sẵn ở trạm ngay dưới sảnh. Chọn món, chọn số ngày, giá và tiền cọc hiện rõ trước khi trả.",
    tip: "Đơn đầu tiên được miễn phí ngày thuê đầu.",
  },
  {
    emoji: "💳",
    title: "Thanh toán bằng ZaloPay, MoMo hoặc Ví",
    text: "Đây là bản dùng thử nên mọi thanh toán đều là giả lập, không trừ tiền thật. Bạn có sẵn {balance} tiền ảo trong Ví RentNear.",
    tip: "Tiền cọc được giữ tạm và hoàn lại khi bạn trả đồ.",
  },
  {
    emoji: "🔓",
    title: "Quét QR trên tủ, lấy đồ, trả đồ",
    text: "Vào mục Đơn thuê, bấm Lấy đồ và quét mã QR trên tủ để mở đúng ngăn. Dùng xong, đặt đồ vào lại ngăn là trả xong, cọc về ngay.",
    tip: "Mỗi lần mở tủ, bạn chụp một ảnh tình trạng đồ để làm căn cứ.",
  },
];

/** Bước 5: hướng dẫn 3 bước cho người mới mở link demo lần đầu. */
export function IntroGuide() {
  const state = useDemo();
  const hydrated = useHydrated();
  const [i, setI] = useState(0);

  if (!hydrated || state.seenIntro) return null;

  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  function finish() {
    markIntroSeen();
    setI(0);
  }

  return (
    <FullScreen>
      <div className="flex flex-1 flex-col bg-gradient-to-b from-brand-50 to-white p-6">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-950">DEMO</span>
          <button type="button" onClick={finish} className="text-sm text-gray-500">
            Bỏ qua
          </button>
        </div>

        <div key={i} className="animate-pop-in flex flex-1 flex-col items-center justify-center text-center">
          <span className="flex size-28 items-center justify-center rounded-full bg-white text-6xl shadow-sm" aria-hidden>
            {step.emoji}
          </span>
          <p className="mt-2 text-xs font-semibold text-brand-700">
            Bước {i + 1}/{STEPS.length}
          </p>
          <h2 className="mt-2 text-xl font-bold">{step.title}</h2>
          <p className="mt-3 text-sm text-gray-600">{step.text.replace("{balance}", formatVND(START_BALANCE))}</p>
          <p className="mt-4 rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-700">{step.tip}</p>
        </div>

        <div className="mb-4 flex justify-center gap-2">
          {STEPS.map((_, n) => (
            <span key={n} className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-brand-600" : "w-2 bg-brand-200"}`} />
          ))}
        </div>

        <div className="flex gap-2">
          {i > 0 ? (
            <button
              type="button"
              onClick={() => setI(i - 1)}
              className="flex-1 rounded-full border border-gray-300 py-3 font-semibold text-gray-700"
            >
              Quay lại
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => (last ? finish() : setI(i + 1))}
            className="flex-[2] rounded-full bg-brand-600 py-3 font-semibold text-white"
          >
            {last ? "Bắt đầu thuê thử" : "Tiếp"}
          </button>
        </div>
      </div>
    </FullScreen>
  );
}
