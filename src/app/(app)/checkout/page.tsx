import type { Metadata } from "next";
import { CheckoutView } from "@/components/CheckoutView";
import { MiniAppHeader } from "@/components/MiniAppHeader";

export const metadata: Metadata = { title: "Thanh toán – RentNear" };

export default function CheckoutPage() {
  return (
    <>
      <MiniAppHeader title="Thanh toán" backHref="/" />
      <CheckoutView />
    </>
  );
}
