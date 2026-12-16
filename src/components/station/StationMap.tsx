"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import type { Station } from "@/data/catalog";

type LatLng = { lat: number; lng: number };

/**
 * Bản đồ OpenStreetMap (Leaflet): miễn phí, không cần khóa API.
 * Hiện 4 trạm tủ, trạm đang chọn nổi bật, và vị trí người dùng nếu họ cho phép.
 */
export function StationMap({
  stations,
  selectedId,
  user,
  onSelect,
}: {
  stations: Station[];
  selectedId: string;
  user: LatLng | null;
  onSelect: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const markers = useRef<Map<string, Marker>>(new Map());
  const userMarker = useRef<Marker | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Tạo bản đồ một lần (Leaflet chỉ chạy được trên trình duyệt nên nạp động).
  useEffect(() => {
    let disposed = false;
    const markerMap = markers.current;
    import("leaflet").then((L) => {
      if (disposed || !box.current) return;
      leaflet.current = L;
      const m = L.map(box.current, { zoomControl: false, attributionControl: true });
      L.control.zoom({ position: "bottomright" }).addTo(m);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      for (const s of stations) {
        const mk = L.marker([s.lat, s.lng], { icon: pin(L, false), title: s.name })
          .addTo(m)
          .on("click", () => onSelectRef.current(s.id));
        mk.bindTooltip(s.name, { direction: "top", offset: [0, -34] });
        markerMap.set(s.id, mk);
      }
      m.fitBounds(L.latLngBounds(stations.map((s) => [s.lat, s.lng])), { padding: [36, 36] });
      map.current = m;
      // Ô bản đồ có thể đổi kích thước sau khi vẽ (khung điện thoại), nên đo lại.
      window.setTimeout(() => m.invalidateSize(), 50);
    });
    return () => {
      disposed = true;
      map.current?.remove();
      map.current = null;
      markerMap.clear();
      userMarker.current = null;
    };
  }, [stations]);

  // Đổi màu ghim của trạm đang chọn và đưa bản đồ tới đó.
  useEffect(() => {
    const L = leaflet.current;
    const m = map.current;
    if (!L || !m) return;
    markers.current.forEach((mk, id) => {
      mk.setIcon(pin(L, id === selectedId));
      mk.setZIndexOffset(id === selectedId ? 1000 : 0);
    });
    const s = stations.find((x) => x.id === selectedId);
    if (s) m.panTo([s.lat, s.lng], { animate: true });
  }, [selectedId, stations]);

  // Vị trí người dùng.
  useEffect(() => {
    const L = leaflet.current;
    const m = map.current;
    if (!L || !m || !user) return;
    const icon = L.divIcon({
      className: "",
      html: '<span class="rn-user-dot"></span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    if (userMarker.current) userMarker.current.setLatLng([user.lat, user.lng]);
    else userMarker.current = L.marker([user.lat, user.lng], { icon, zIndexOffset: 2000, title: "Vị trí của bạn" }).addTo(m);
    const near = stations.find((x) => x.id === selectedId);
    const pts: [number, number][] = [[user.lat, user.lng]];
    if (near) pts.push([near.lat, near.lng]);
    m.fitBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 15 });
  }, [user, selectedId, stations]);

  return <div ref={box} className="h-full w-full" role="application" aria-label="Bản đồ các trạm tủ RentNear" />;
}

function pin(L: typeof import("leaflet"), active: boolean) {
  return L.divIcon({
    className: "",
    html: `<span class="rn-pin${active ? " rn-pin-active" : ""}"><span>R</span></span>`,
    iconSize: [34, 42],
    iconAnchor: [17, 40],
  });
}
