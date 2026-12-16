import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MiniAppHeader } from "@/components/ui/MiniAppHeader";
import { ScanView } from "@/components/orders/ScanView";
import { stations } from "@/data/catalog";
import { initialLockers } from "@/data/lockers";

/** Trang mở ra khi khách quét mã QR dán trên một ngăn tủ của một trạm: /tram/royal-city/tu/12. */
export function generateStaticParams() {
  return stations.flatMap((s) => initialLockers().map((l) => ({ slug: s.id, id: String(l.id) })));
}

export const metadata: Metadata = { title: "RentNear – Ngăn tủ" };

export default async function StationLockerPage({ params }: PageProps<"/tram/[slug]/tu/[id]">) {
  const { slug, id } = await params;
  const station = stations.find((s) => s.id === slug);
  const locker = initialLockers().find((l) => String(l.id) === id);
  if (!station || !locker) notFound();

  return (
    <>
      <MiniAppHeader title={`${station.name} · Ngăn #${locker.id}`} backHref="/tram" />
      <ScanView lockerId={locker.id} stationId={station.id} />
    </>
  );
}
