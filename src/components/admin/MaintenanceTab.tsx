"use client";

import { useState } from "react";
import { formatVND, getItem, getStation, stations, type CategorySlug } from "@/data/catalog";
import { buildDataset } from "@/lib/analytics";
import { fileDamageClaim, formatTime, useDemo } from "@/lib/stores/demo-store";
import { POLICY } from "@/data/policy";
import { PhotoThumb, PhotoViewer, type ViewerData } from "./CustomerTools";
import { CustomerCases } from "./CustomerCases";
import { initialLockers } from "@/data/lockers";
import {
  FAULT_REASONS,
  REPAIR_ISSUES,
  finishRepair,
  fixFault,
  inspect,
  inspectionKey,
  markServiced,
  reportFault,
  unitKey,
  useOps,
  type FaultReason,
  type RepairIssue,
} from "@/lib/stores/ops-store";
import { ItemPhoto } from "@/components/ui/ItemPhoto";
import { Bar } from "./charts";

const HOUR = 3_600_000;

/** Số lượt thuê giữa hai lần bảo dưỡng của từng món (mặc định 20). */
const SERVICE_EVERY: Record<string, number> = {
  "may-chieu": 15,
  "may-hut-bui": 15,
  "may-giat-tham": 12,
  "tui-ngu": 15,
  "board-game": 30,
  "den-trang-tri": 25,
};
const serviceEvery = (itemId: string) => SERVICE_EVERY[itemId] ?? 20;

const CHECKLIST: Record<CategorySlug, string> = {
  "nha-cua": "Vệ sinh, thay túi lọc hoặc chổi, kiểm tra dây điện và pin",
  "da-ngoai": "Giặt sấy, kiểm tra khoá kéo, cọc lều, khung gấp",
  "su-kien": "Sạc đầy pin, thử loa, micro, đèn, bổ sung dung dịch",
  "giai-tri": "Lau ống kính hoặc đèn chiếu, kiểm tra tay cầm, cáp, thẻ nhớ",
  "am-thuc": "Rửa, khử khuẩn, kiểm tra lớp chống dính và dây nguồn",
};

/** Tab Bảo trì: kiểm tra đồ sau khi trả, bảo dưỡng định kỳ, sửa chữa và lỗi ngăn tủ. */
export function MaintenanceTab({ now }: { now: number }) {
  useDemo();
  const ops = useOps();
  const [stationId, setStationId] = useState<string | null>(null);
  const [grading, setGrading] = useState<Grading | null>(null);
  const [viewer, setViewer] = useState<ViewerData | null>(null);
  const [lockForm, setLockForm] = useState({ station: stations[0].id, locker: "1", reason: "stuck" as FaultReason });

  const at = (id: string) => stationId === null || stationId === id;
  const data = buildDataset(now, true);

  // 1. Hàng chờ kiểm tra: đồ khách vừa trả (đơn thật: mọi đơn đã trả; số liệu mẫu: 36 giờ gần nhất)
  const queue = data.orders
    .filter((o) => o.status === "returned" && o.returnedAt !== null && at(o.stationId) && (o.source === "live" || o.returnedAt > now - 36 * HOUR))
    .flatMap((o) => o.lines.map((l) => ({ o, l, key: inspectionKey(o.id, l.lockerId) })))
    .filter((x) => !ops.inspections[x.key])
    .sort((a, b) => (b.o.returnedAt ?? 0) - (a.o.returnedAt ?? 0));

  // 2. Bảo dưỡng định kỳ theo số lượt thuê từ lần bảo dưỡng gần nhất
  const units = stations
    .filter((s) => at(s.id))
    .flatMap((s) =>
      initialLockers()
        .filter((l) => l.itemId)
        .map((l) => {
          const key = unitKey(s.id, l.id);
          const last = Math.max(data.lastService[key] ?? 0, ops.services[key] ?? 0);
          let rentals = 0;
          for (const o of data.orders) {
            if (o.stationId !== s.id || o.pickedUpAt === null || o.pickedUpAt <= last) continue;
            for (const line of o.lines) if (line.lockerId === l.id) rentals++;
          }
          const every = serviceEvery(l.itemId!);
          return { stationId: s.id, lockerId: l.id, itemId: l.itemId!, last, rentals, every, ratio: rentals / every };
        }),
    )
    .sort((a, b) => b.ratio - a.ratio);
  const due = units.filter((u) => u.ratio >= 1);

  const repairs = ops.repairs.filter((r) => r.doneAt === null && at(r.stationId));
  const doneRepairs = ops.repairs.filter((r) => r.doneAt !== null && at(r.stationId)).slice(0, 4);
  const faults = ops.faults.filter((f) => f.fixedAt === null && at(f.stationId));
  const fixedFaults = ops.faults.filter((f) => f.fixedAt !== null && at(f.stationId)).slice(0, 4);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {[null, ...stations.map((s) => s.id)].map((id) => (
          <button
            key={id ?? "all"}
            type="button"
            onClick={() => setStationId(id)}
            className={`rounded-full px-4 py-2 text-sm font-medium ring-1 ${
              stationId === id ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-slate-700 ring-slate-200"
            }`}
          >
            {id ? getStation(id).name : "Cả 4 trạm"}
          </button>
        ))}
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*]:min-w-0">
        <Count label="Chờ kiểm tra sau trả" value={queue.length} tone={queue.length ? "amber" : undefined} />
        <Count label="Đồ đang sửa" value={repairs.length} tone={repairs.length ? "rose" : undefined} />
        <Count label="Đến hạn bảo dưỡng" value={due.length} tone={due.length ? "amber" : undefined} />
        <Count label="Ngăn tủ bị báo lỗi" value={faults.length} tone={faults.length ? "rose" : undefined} />
      </section>

      <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        {/* Kiểm tra sau trả */}
        <Card title="Kiểm tra đồ sau khi khách trả" sub="Bấm vào ảnh để xem ảnh lúc nhận, lúc trả và liên hệ khách. Chấm mức theo bảng phí: hao mòn miễn phí, hỏng nhẹ trừ 10–30% cọc, hỏng nặng thu tối đa bằng giá trị món.">
          {queue.length === 0 ? (
            <Empty text="Đã kiểm tra hết đồ vừa trả." />
          ) : (
            <ul className="space-y-2">
              {queue.slice(0, 8).map(({ o, l, key }) => {
                const item = getItem(l.itemId)!;
                const unit = { stationId: o.stationId, lockerId: l.lockerId, itemId: l.itemId, orderCode: o.code };
                const g = grading?.key === key ? grading : null;
                const lightAmount = g ? Math.round((l.deposit * g.rate) / 1000) * 1000 : 0;
                const covered = (o.protectionTotal ?? 0) > 0;
                const openViewer = () =>
                  setViewer({
                    title: `${item.name} · đơn ${o.code}`,
                    itemId: l.itemId,
                    pickupPhoto: o.source === "live" ? o.pickupPhoto : "sample",
                    returnPhoto: o.returnPhoto,
                    customerName: o.customerName,
                    customerPhone: o.customerPhone,
                    note: `Trả lúc ${o.returnedAt ? formatTime(o.returnedAt) : ""} tại ${getStation(o.stationId).name}, ngăn #${l.lockerId}. Cọc món này ${formatVND(l.deposit)}${covered ? ", khách có gói bảo vệ" : ""}.`,
                    message: `RentNear xin chào, nhân viên đang kiểm tra ${item.name} bạn vừa trả (đơn ${o.code}). Mình muốn trao đổi thêm về tình trạng đồ.`,
                  });

                function submit() {
                  if (!g) return;
                  const amount = g.level === "light" ? lightAmount : Math.min(item.retailPrice, Math.max(0, Number(g.amount) || 0));
                  inspect(key, "damaged", unit, g.issue);
                  if (o.source === "live" && o.userId) {
                    const label = g.level === "light" ? `Hỏng nhẹ (${Math.round(g.rate * 100)}% cọc)` : "Hỏng nặng";
                    fileDamageClaim(o.userId, o.id, l.itemId, g.level, amount, `${label} · ${item.name}: ${REPAIR_ISSUES[g.issue].label.toLowerCase()}`);
                  }
                  setGrading(null);
                }

                return (
                  <li key={key} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex gap-3">
                      <button type="button" onClick={openViewer} className="relative shrink-0" aria-label="Xem ảnh khách chụp lúc nhận và lúc trả">
                        <PhotoThumb photo={o.returnPhoto} itemId={l.itemId} size={64} className="size-16 rounded-lg" />
                        <span className="absolute bottom-0.5 right-0.5 rounded bg-slate-900/70 px-1 text-[9px] font-semibold text-white">🔍 Ảnh</span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {o.source === "live" ? <span className="mr-1 rounded bg-amber-300 px-1 text-[10px] font-bold text-amber-950">MỚI</span> : null}
                          {item.name}
                          {covered ? <span className="ml-1 text-[11px] text-brand-700">🛡️ có gói bảo vệ</span> : null}
                        </p>
                        <p className="text-xs text-slate-500">
                          {getStation(o.stationId).name} · ngăn #{l.lockerId} · đơn {o.code}
                        </p>
                        <p className="text-xs text-slate-500">
                          Trả lúc {o.returnedAt ? formatTime(o.returnedAt) : ""}
                          {o.customerName ? ` · ${o.customerName}` : ""}
                          {o.dueAt && o.returnedAt && o.returnedAt > o.dueAt ? <span className="text-amber-600"> · trả trễ</span> : null}
                        </p>
                        <button type="button" onClick={openViewer} className="mt-0.5 text-[11px] font-medium text-brand-700">
                          Xem ảnh {o.customerPhone ? "và liên hệ khách" : "lúc nhận, lúc trả"} ›
                        </button>
                      </div>
                    </div>
                    {g ? (
                      <div className="mt-2 space-y-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                        <div className="flex gap-1.5">
                          {(["light", "heavy"] as const).map((lv) => (
                            <button
                              key={lv}
                              type="button"
                              onClick={() => setGrading({ ...g, level: lv })}
                              className={`flex-1 rounded-full py-1.5 font-semibold ring-1 ${g.level === lv ? "bg-rose-600 text-white ring-rose-600" : "bg-white text-rose-700 ring-rose-200"}`}
                            >
                              {lv === "light" ? "Hỏng nhẹ" : "Hỏng nặng"}
                            </button>
                          ))}
                        </div>
                        {g.level === "light" ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-500">Trừ</span>
                            {POLICY.lightRates.map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setGrading({ ...g, rate: r })}
                                className={`rounded-full px-2.5 py-1 font-semibold ring-1 ${g.rate === r ? "bg-slate-800 text-white ring-slate-800" : "bg-white text-slate-700 ring-slate-200"}`}
                              >
                                {Math.round(r * 100)}%
                              </button>
                            ))}
                            <span className="ml-auto font-semibold">{covered ? "Miễn phí (gói bảo vệ)" : formatVND(lightAmount)}</span>
                          </div>
                        ) : (
                          <label className="flex items-center gap-2">
                            <span className="shrink-0 text-slate-500">Thu bồi thường</span>
                            <input
                              type="number"
                              min={0}
                              max={item.retailPrice}
                              step={10000}
                              value={g.amount}
                              onChange={(e) => setGrading({ ...g, amount: e.target.value })}
                              className="w-full min-w-0 rounded-lg border border-slate-200 px-2 py-1"
                              aria-label="Số tiền bồi thường"
                            />
                            <span className="shrink-0 text-slate-400">tối đa {formatVND(item.retailPrice)}</span>
                          </label>
                        )}
                        <select
                          value={g.issue}
                          onChange={(e) => setGrading({ ...g, issue: e.target.value as RepairIssue })}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1"
                          aria-label="Việc cần sửa"
                        >
                          {(Object.keys(REPAIR_ISSUES) as RepairIssue[]).map((issue) => (
                            <option key={issue} value={issue}>
                              Chuyển sửa: {REPAIR_ISSUES[issue].label} · ~{formatVND(REPAIR_ISSUES[issue].cost)}
                            </option>
                          ))}
                        </select>
                        <div className="flex gap-2">
                          <button type="button" onClick={submit} className="flex-1 rounded-full bg-rose-600 py-1.5 font-semibold text-white">
                            {o.source === "live" ? "Ghi nhận và báo khách bồi thường" : "Ghi nhận (đơn mẫu)"}
                          </button>
                          <button type="button" onClick={() => setGrading(null)} className="px-2 text-slate-500">
                            Huỷ
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => inspect(key, "ok", unit)}
                          className="flex-1 rounded-full bg-emerald-600 py-1.5 text-xs font-semibold text-white"
                        >
                          ✓ Hao mòn bình thường
                        </button>
                        <button
                          type="button"
                          onClick={() => setGrading({ key, level: "light", rate: 0.1, amount: String(item.retailPrice), issue: "missing_part" })}
                          className="flex-1 rounded-full border border-rose-300 py-1.5 text-xs font-semibold text-rose-700"
                        >
                          Chấm mức hỏng
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {queue.length > 8 ? <p className="mt-2 text-xs text-slate-500">Còn {queue.length - 8} món nữa.</p> : null}
        </Card>

        {/* Đang sửa */}
        <Card title="Đồ đang sửa" sub="Chiếc đồ đang sửa tạm ngừng cho thuê. Bấm Sửa xong để đưa về tủ, chi phí được tính vào tab Tổng quan.">
          {repairs.length === 0 ? (
            <Empty text="Không có đồ nào đang sửa." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {repairs.map((r) => {
                const item = getItem(r.itemId)!;
                return (
                  <li key={r.id} className="flex items-center gap-3 py-2">
                    <ItemPhoto item={item} size={40} className="size-10 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {getStation(r.stationId).name} · ngăn #{r.lockerId} · {REPAIR_ISSUES[r.issue].label} · ~{formatVND(r.cost)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Mở phiếu {formatTime(r.openedAt)}
                        {r.orderCode ? ` · sau đơn ${r.orderCode}` : ""}
                      </p>
                    </div>
                    <button type="button" onClick={() => finishRepair(r.id)} className="shrink-0 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white">
                      Sửa xong
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {doneRepairs.length ? (
            <div className="mt-3 border-t border-slate-100 pt-2">
              <p className="text-xs font-medium text-slate-500">Vừa sửa xong</p>
              <ul className="mt-1 space-y-0.5 text-xs text-slate-500">
                {doneRepairs.map((r) => (
                  <li key={r.id}>
                    {getItem(r.itemId)?.name} · {getStation(r.stationId).name} · {formatVND(r.cost)} · {r.doneAt ? formatTime(r.doneAt) : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      </div>

      <CustomerCases now={now} onView={setViewer} />

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        {/* Bảo dưỡng định kỳ */}
        <Card title="Bảo dưỡng định kỳ" sub="Mỗi chiếc đồ đến hạn bảo dưỡng sau một số lượt thuê (thường 20 lượt, máy chiếu và máy hút bụi 15 lượt).">
          <ul className="divide-y divide-slate-100">
            {units.slice(0, 10).map((u) => {
              const item = getItem(u.itemId)!;
              const isDue = u.ratio >= 1;
              return (
                <li key={`${u.stationId}:${u.lockerId}`} className="flex items-center gap-3 py-2.5">
                  <ItemPhoto item={item} size={40} className="size-10 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      {isDue ? <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Đến hạn</span> : null}
                    </div>
                    <p className="text-xs text-slate-500">
                      {getStation(u.stationId).name} · ngăn #{u.lockerId} · lần trước {u.last ? formatTime(u.last).split(" ").pop() : "chưa có"}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <Bar value={Math.min(u.rentals, u.every)} max={u.every} className={isDue ? "bg-amber-500" : "bg-brand-500"} />
                      <span className="w-14 shrink-0 text-right text-[11px] text-slate-500">
                        {u.rentals}/{u.every} lượt
                      </span>
                    </div>
                    {isDue ? <p className="mt-1 text-[11px] text-slate-500">Việc cần làm: {CHECKLIST[item.category]}.</p> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => markServiced(u.stationId, u.lockerId)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${isDue ? "bg-brand-600 text-white" : "border border-slate-300 text-slate-600"}`}
                  >
                    Đã bảo dưỡng
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* Lỗi ngăn tủ */}
        <Card title="Lỗi ngăn tủ" sub="Khách báo lỗi khi mở tủ hoặc quét mã trên ngăn. Ngăn bị khoá, không ai thuê được cho tới khi sửa xong.">
          {faults.length === 0 ? (
            <Empty text="Không có ngăn nào đang lỗi." />
          ) : (
            <ul className="space-y-2">
              {faults.map((f) => (
                <li key={f.id} className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-rose-900">
                        {getStation(f.stationId).name} · ngăn #{f.lockerId}
                      </p>
                      <p className="text-xs text-rose-800">{FAULT_REASONS[f.reason]}</p>
                      <p className="text-[11px] text-rose-700/80">
                        {f.by} · {formatTime(f.at)}
                      </p>
                    </div>
                    <button type="button" onClick={() => fixFault(f.id)} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-300">
                      Sửa xong, mở khoá
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-sm font-semibold">Khoá một ngăn để bảo trì</p>
            <div className="mt-2 grid grid-cols-[1fr_5rem] gap-2">
              <select
                value={lockForm.station}
                onChange={(e) => setLockForm({ ...lockForm, station: e.target.value })}
                className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                aria-label="Trạm"
              >
                {stations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={40}
                value={lockForm.locker}
                onChange={(e) => setLockForm({ ...lockForm, locker: e.target.value })}
                className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                aria-label="Số ngăn"
              />
              <select
                value={lockForm.reason}
                onChange={(e) => setLockForm({ ...lockForm, reason: e.target.value as FaultReason })}
                className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                aria-label="Lý do"
              >
                {(Object.keys(FAULT_REASONS) as FaultReason[]).map((r) => (
                  <option key={r} value={r}>
                    {FAULT_REASONS[r]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const n = Number(lockForm.locker);
                  if (n >= 1 && n <= 40) reportFault(lockForm.station, n, lockForm.reason, "Nhân viên vận hành");
                }}
                className="rounded-lg bg-slate-800 text-sm font-semibold text-white"
              >
                Khoá
              </button>
            </div>
          </div>

          {fixedFaults.length ? (
            <div className="mt-3 border-t border-slate-100 pt-2">
              <p className="text-xs font-medium text-slate-500">Đã sửa gần đây</p>
              <ul className="mt-1 space-y-0.5 text-xs text-slate-500">
                {fixedFaults.map((f) => (
                  <li key={f.id}>
                    {getStation(f.stationId).name} · ngăn #{f.lockerId} · {FAULT_REASONS[f.reason]} · {f.fixedAt ? formatTime(f.fixedAt) : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      </div>

      {viewer ? <PhotoViewer data={viewer} onClose={() => setViewer(null)} /> : null}
    </div>
  );
}

type Grading = { key: string; level: "light" | "heavy"; rate: number; amount: string; issue: RepairIssue };

function Card({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/60">
      <h2 className="font-display text-base font-semibold">{title}</h2>
      {sub ? <p className="mb-3 mt-0.5 text-xs text-slate-500">{sub}</p> : <div className="mb-3" />}
      {children}
    </section>
  );
}

function Count({ label, value, tone }: { label: string; value: number; tone?: "amber" | "rose" }) {
  const color = tone === "amber" ? "text-amber-600" : tone === "rose" ? "text-rose-600" : "text-slate-900";
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/60">
      <p className={`font-display text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">{text}</p>;
}
