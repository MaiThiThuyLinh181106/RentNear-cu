"use client";

import { createPortal } from "react-dom";

/** Màn hình phủ toàn bộ khung điện thoại (dùng cho cổng thanh toán, quét QR mở tủ). */
export function FullScreen({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-center bg-black/50">
      <div
        className={`flex h-dvh w-full max-w-[430px] flex-col overflow-y-auto pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] ${
          dark ? "bg-gray-950 text-white" : "bg-white"
        }`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
