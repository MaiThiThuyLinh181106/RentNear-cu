"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Trang chủ", icon: "🏠" },
  { href: "/orders", label: "Đơn thuê", icon: "📦" },
  { href: "/wallet", label: "Ví", icon: "💳" },
  { href: "/account", label: "Tài khoản", icon: "👤" },
];

export function BottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" || pathname.startsWith("/c/") || pathname.startsWith("/item/") : pathname.startsWith(href);

  return (
    <nav className="sticky bottom-0 z-20 grid grid-cols-4 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]">
      {tabs.map((tab) => {
        const active = isActive(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${active ? "font-semibold text-brand-600" : "text-gray-500"}`}
          >
            <span className={`text-xl ${active ? "" : "grayscale opacity-70"}`} aria-hidden>
              {tab.icon}
            </span>
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
