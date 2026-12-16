import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MiniAppHeader } from "@/components/ui/MiniAppHeader";
import { StationLanding } from "@/components/station/StationLanding";
import { stations } from "@/data/catalog";

/** Trang mở ra khi khách quét mã QR lớn dán ở sảnh một trạm. */
export function generateStaticParams() {
  return stations.map((s) => ({ slug: s.id }));
}

export const metadata: Metadata = { title: "RentNear – Trạm tủ" };

export default async function StationPage({ params }: PageProps<"/tram/[slug]">) {
  const { slug } = await params;
  const station = stations.find((s) => s.id === slug);
  if (!station) notFound();

  return (
    <>
      <MiniAppHeader title={station.name} backHref="/tram" />
      <StationLanding stationId={station.id} />
    </>
  );
}
