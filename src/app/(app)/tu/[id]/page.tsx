import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MiniAppHeader } from "@/components/ui/MiniAppHeader";
import { ScanView } from "@/components/orders/ScanView";
import { initialLockers } from "@/data/lockers";

/** Trang mở ra khi khách quét mã QR dán trên từng ngăn tủ: /tu/1 … /tu/40. */
export function generateStaticParams() {
  return initialLockers().map((l) => ({ id: String(l.id) }));
}

export async function generateMetadata({ params }: PageProps<"/tu/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: `RentNear – Ngăn tủ #${id}` };
}

export default async function LockerPage({ params }: PageProps<"/tu/[id]">) {
  const { id } = await params;
  const locker = initialLockers().find((l) => String(l.id) === id);
  if (!locker) notFound();

  return (
    <>
      <MiniAppHeader title={`Ngăn tủ #${locker.id}`} backHref="/" />
      <ScanView lockerId={locker.id} />
    </>
  );
}
