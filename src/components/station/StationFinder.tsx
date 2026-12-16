"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { items, stations, type Station } from "@/data/catalog";
import { available, setStation, useDemo, useHydrated } from "@/lib/stores/demo-store";
import { distanceKm, formatKm } from "@/lib/station";
import { ClockIcon, LocateIcon, MapPinIcon, RouteIcon } from "@/components/ui/Icons";
import { StationMap } from "@/components/station/StationMap";

type LatLng = { lat: number; lng: number };
type GeoState = "idle" | "locating" | "found" | "denied" | "unsupported";

/** Tìm trạm tủ gần nhất: bản đồ, nút lấy vị trí và danh sách 4 trạm xếp theo khoảng cách. */
export function StationFinder() {
  const state = useDemo();
  const hydrated = useHydrated();
  const [user, setUser] = useState<LatLng | null>(null);
  const [geo, setGeo] = useState<GeoState>("idle");
  const [focus, setFocus] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const list = useMemo(() => {
    const withDist = stations.map((s) => ({ s, km: user ? distanceKm(user, s) : null }));
    return user ? withDist.sort((a, b) => (a.km ?? 0) - (b.km ?? 0)) : withDist;
  }, [user]);

  const selectedId = focus ?? state.stationId;
  const nearestId = user ? list[0].s.id : null;

  function locate() {
    if (!("geolocation" in navigator)) {
      setGeo("unsupported");
      return;
    }
    setGeo("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUser(here);
        setGeo("found");
        const nearest = [...stations].sort((a, b) => distanceKm(here, a) - distanceKm(here, b))[0];
        setFocus(nearest.id);
      },
      () => setGeo("denied"),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  function choose(id: string) {
    setStation(id);
    setFocus(id);
    setSaved(id);
  }

  return (
    <main className="flex flex-1 flex-col">
      <div className="relative h-72 w-full shrink-0 bg-slate-200">
        {hydrated ? (
          <StationMap stations={stations} selectedId={selectedId} user={user} onSelect={(id) => setFocus(id)} />
        ) : null}
        <button
          type="button"
          onClick={locate}
          disabled={geo === "locating"}
          className="absolute left-3 top-3 z-[500] flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-700 shadow-md ring-1 ring-slate-200 disabled:opacity-70"
        >
          <LocateIcon className="size-4" />
          {geo === "locating" ? "Đang tìm vị trí…" : "Tìm tủ gần tôi"}
        </button>
      </div>

      <div className="-mt-4 flex flex-1 flex-col gap-3 rounded-t-3xl bg-slate-50 px-4 pb-6 pt-5 relative z-[400]">
        <div>
          <h2 className="text-lg font-semibold">Trạm tủ RentNear tại Hà Nội</h2>
          <p className="text-sm text-slate-500">
            {geo === "found"
              ? "Đã xếp theo khoảng cách từ vị trí của bạn."
              : "4 trạm đang hoạt động, mở cửa 24/7. Bấm “Tìm tủ gần tôi” để xem trạm gần nhất."}
          </p>
        </div>

        {geo === "denied" || geo === "unsupported" ? (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            Không lấy được vị trí của bạn. Hãy cho phép trình duyệt dùng vị trí, hoặc chọn trạm trong danh sách bên dưới.
          </p>
        ) : null}

        {hydrated
          ? list.map(({ s, km }) => (
              <StationCard
                key={s.id}
                station={s}
                km={km}
                nearest={s.id === nearestId}
                current={s.id === state.stationId}
                focused={s.id === selectedId}
                freeItems={items.reduce((n, i) => n + available(state, i.id, s.id), 0)}
                justSaved={saved === s.id}
                onFocus={() => setFocus(s.id)}
                onChoose={() => choose(s.id)}
              />
            ))
          : null}

        <p className="pt-1 text-center text-[11px] text-slate-400">
          Vị trí trên bản đồ là gần đúng. Dữ liệu bản đồ © OpenStreetMap.
        </p>
      </div>
    </main>
  );
}

function StationCard({
  station: s,
  km,
  nearest,
  current,
  focused,
  freeItems,
  justSaved,
  onFocus,
  onChoose,
}: {
  station: Station;
  km: number | null;
  nearest: boolean;
  current: boolean;
  focused: boolean;
  freeItems: number;
  justSaved: boolean;
  onFocus: () => void;
  onChoose: () => void;
}) {
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`;
  return (
    <section
      onClick={onFocus}
      className={`cursor-pointer rounded-2xl bg-white p-4 shadow-sm ring-1 transition ${
        focused ? "ring-2 ring-brand-500" : "ring-slate-200"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <MapPinIcon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-semibold">{s.name}</h3>
            {nearest ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">Gần bạn nhất</span>
            ) : null}
            {current ? (
              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-semibold text-brand-800">Trạm của bạn</span>
            ) : null}
          </div>
          <p className="text-sm text-slate-600">{s.address}</p>
          <p className="mt-0.5 text-xs text-slate-500">{s.spot}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
            {km !== null ? <span className="font-semibold text-brand-700">Cách bạn {formatKm(km)}</span> : null}
            <span className="flex items-center gap-1">
              <ClockIcon className="size-3.5" /> Mở 24/7
            </span>
            <span>{freeItems} món sẵn trong tủ</span>
          </div>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <a
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-300 py-2 text-sm font-medium text-slate-700"
        >
          <RouteIcon className="size-4" /> Chỉ đường
        </a>
        {current ? (
          <Link
            href="/"
            onClick={(e) => e.stopPropagation()}
            className="flex-1 rounded-full bg-brand-700 py-2 text-center text-sm font-semibold text-white"
          >
            {justSaved ? "✓ Đã chọn · Xem đồ" : "Xem đồ ở trạm này"}
          </Link>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChoose();
            }}
            className="flex-1 rounded-full bg-brand-700 py-2 text-sm font-semibold text-white"
          >
            Chọn trạm này
          </button>
        )}
      </div>
    </section>
  );
}
