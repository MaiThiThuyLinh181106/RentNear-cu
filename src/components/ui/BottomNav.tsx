"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BoxIcon, HomeIcon, MapPinIcon, UserIcon, WalletIcon } from "@/components/ui/Icons";

const tabs = [
  { href: "/", label: "Trang chủ", Icon: HomeIcon },
  { href: "/tram", label: "Tìm tủ", Icon: MapPinIcon },
  { href: "/orders", label: "Đơn thuê", Icon: BoxIcon },
  { href: "/wallet", label: "Ví", Icon: WalletIcon },
  { href: "/account", label: "Tài khoản", Icon: UserIcon },
];

export function BottomNav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/" || pathname.startsWith("/c/") || pathname.startsWith("/item/") || pathname.startsWith("/combo/")
      : pathname.startsWith(href);

  return (
    <nav className="sticky bottom-0 z-20 grid grid-cols-5 border-t border-slate-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      {tabs.map(({ href, label, Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            className={`flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] ${
              active ? "font-semibold text-brand-700" : "text-slate-500"
            }`}
          >
            <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active ? "bg-brand-100" : ""}`}>
              <Icon className="size-5" />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
