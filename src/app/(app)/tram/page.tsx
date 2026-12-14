import type { Metadata } from "next";
import { MiniAppHeader } from "@/components/MiniAppHeader";
import { StationFinder } from "@/components/StationFinder";

export const metadata: Metadata = { title: "RentNear – Tìm tủ gần bạn" };

export default function StationsPage() {
  return (
    <>
      <MiniAppHeader title="Tìm tủ gần bạn" />
      <StationFinder />
    </>
  );
}
