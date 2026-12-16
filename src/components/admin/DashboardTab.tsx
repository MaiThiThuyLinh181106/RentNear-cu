"use client";

import { useState } from "react";
import { POLICY } from "@/data/policy";
import { ContactButtons } from "./CustomerTools";
import { categories, formatVND, getItem, getStation, stations } from "@/data/catalog";
import { COSTS, FIXED_LABEL, HEAT_BLOCKS, HEAT_DAYS, MONTHLY_FIXED, buildDataset, computeStats, monthlyByStation, type Money } from "@/lib/analytics";
import { formatDate, formatTime, METHOD_LABEL, STATUS_LABEL, useDemo } from "@/lib/stores/demo-store";
import { useAuth } from "@/lib/stores/auth-store";
import { useOps } from "@/lib/stores/ops-store";
import { ItemPhoto } from "@/components/ui/ItemPhoto";
import { Bar, ColorLegend, ColumnChart, Donut, GroupedColumns, Heatmap, Legend, LineChart, MoneyChart, PALETTE, shortVND, STATION_COLOR } from "./charts";

const DAY = 86_400_000;
const PERIODS = [
  { days: 7, label: "7 ngày" },
  { days: 30, label: "30 ngày" },
  { days: 90, label: "90 ngày" },
];

const CATEGORY_COLOR = [PALETTE[0], PALETTE[1], PALETTE[2], PALETTE[3], PALETTE[4]];
const METHOD_COLOR = { wallet: PALETTE[0], zalopay: PALETTE[2], momo: PALETTE[4] } as const;
const METRICS = [
  { key: "profit", label: "Lợi nhuận" },
  { key: "revenue", label: "Doanh thu" },
] as const;
type Metric = (typeof METRICS)[number]["key"];

/** Tên ngắn của trạm cho chú thích biểu đồ. */
const shortName = (id: string) => getStation(id).name.replace(" Nguyễn Cơ Thạch", "");

/** Tab Tổng quan: doanh thu, chi phí, lợi nhuận và các chỉ số giúp tối ưu kinh doanh. */
export function DashboardTab({ now }: { now: number }) {
  // Vẽ lại khi có đơn mới, tài khoản mới hoặc phiếu sửa chữa mới
  useDemo();
  useAuth();
  const ops = useOps();
  const [days, setDays] = useState(30);
  const [stationId, setStationId] = useState<string | null>(null);
  const [showCosts, setShowCosts] = useState(false);
  const [monthMetric, setMonthMetric] = useState<Metric>("profit");
  const [lineMetric, setLineMetric] = useState<Metric>("revenue");

  const data = buildDataset(now, true);
  // Đơn khách vừa đặt ở tab khác (sau lúc mở trang) vẫn được tính ngay
  const to = Math.max(now, ...data.orders.filter((o) => o.source === "live").map((o) => o.createdAt)) + 1;
  const from = Math.max(data.from, to - days * DAY);
  const stats = computeStats(data, { from, to, stationId }, now, ops.repairs);
  const m = stats.money;
  const margin = m.revenue ? m.profit / m.revenue : 0;
  const maxItemRev = Math.max(1, ...stats.byItem.map((x) => x.revenue));
  const topItems = [...stats.byItem].sort((a, b) => b.revenue - a.revenue);
  const months = monthlyByStation(data, now, ops.repairs);
  const hourly = HEAT_BLOCKS.map((h, j) => ({
    label: `${h}h`,
    value: stats.heat.reduce((n, row) => n + row[j], 0),
  }));
  const recent = data.orders.filter((o) => o.createdAt < to && (stationId === null || o.stationId === stationId)).slice(0, 8);

  return (
    <div className="flex flex-col gap-4">
      {/* Bộ lọc */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-white p-1 shadow-sm ring-1 ring-slate-200">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              type="button"
              onClick={() => setDays(p.days)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${days === p.days ? "bg-brand-700 text-white" : "text-slate-600"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <select
          value={stationId ?? ""}
          onChange={(e) => setStationId(e.target.value || null)}
          className="rounded-full bg-white px-4 py-2 text-sm shadow-sm ring-1 ring-slate-200"
          aria-label="Chọn trạm"
        >
          <option value="">Cả 4 trạm</option>
          {stations.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <p className="rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-800">
        Số liệu mẫu mô phỏng 3 tháng đầu vận hành 4 trạm, cộng thêm {data.liveOrders} đơn thuê thử trên trình duyệt này (gắn nhãn
        MỚI). Từ {formatDate(from)} đến {formatDate(to)}.
      </p>

      {/* Chỉ số chính */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*]:min-w-0">
        <Kpi label="Doanh thu" value={m.revenue} prev={stats.prev?.revenue} hint={`Thuê ${shortVND(m.rent)} · Hội viên ${shortVND(m.membership)} · Vật tư ${shortVND(m.supplies)} · Bảo vệ ${shortVND(m.protection)}`} />
        <Kpi label="Chi phí" value={m.cost} prev={stats.prev?.cost} invert hint="Chia sẻ BQL, vận hành, khấu hao, giá vốn vật tư, sửa chữa" />
        <Kpi
          label="Lợi nhuận"
          value={m.profit}
          prev={stats.prev?.profit}
          hint={`Biên lợi nhuận ${Math.round(margin * 100)}%`}
          tone={m.profit >= 0 ? "good" : "bad"}
        />
        <Kpi label="Đơn thuê" value={stats.orders} prev={stats.prevOrders ?? undefined} count hint={`${stats.rentals} lượt đồ · ${stats.cancelled} đơn huỷ`} />
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 [&>*]:min-w-0">
        <Mini label="Khách hàng" value={stats.customers.toLocaleString("vi-VN")} sub={`${Math.round(stats.repeatRate * 100)}% quay lại thuê`} />
        <Mini label="Giá trị đơn TB" value={formatVND(Math.round(stats.avgOrder))} sub="tiền thuê / đơn" />
        <Mini label="Công suất đồ" value={`${Math.round(stats.utilization * 100)}%`} sub="thời gian đồ ở nhà khách" />
        <Mini label="Hội viên mới" value={String(stats.members)} sub={`${shortVND(m.membership)} doanh thu`} />
        <Mini label="Trả trễ hạn" value={`${Math.round(stats.lateRate * 100)}%`} sub="số đơn đã trả" warn={stats.lateRate > 0.1} />
        <Mini label="Cọc đang giữ" value={shortVND(stats.deposits.held)} sub="không tính doanh thu" />
      </section>

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr] [&>*]:min-w-0">
        <Card
          title={days <= 31 ? "Doanh thu, chi phí và lợi nhuận theo ngày" : "Doanh thu, chi phí và lợi nhuận theo tuần"}
          right={
            <Legend
              items={[
                { label: "Doanh thu", className: "bg-brand-500" },
                { label: "Chi phí", className: "bg-slate-300" },
                { label: "Lợi nhuận", className: "bg-amber-500" },
              ]}
            />
          }
        >
          <MoneyChart data={stats.series} />
        </Card>

        <Card
          title="Chi phí và tiền cọc"
          right={
            <button type="button" onClick={() => setShowCosts((v) => !v)} className="text-xs font-medium text-brand-700">
              {showCosts ? "Ẩn giả định" : "Xem giả định"}
            </button>
          }
        >
          <CostBreakdown m={m} />
          {showCosts ? (
            <ul className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
              <li>Chia sẻ doanh thu cho Ban quản lý: {COSTS.revenueShare * 100}% (thay tiền thuê mặt bằng)</li>
              <li>Phí ZaloPay/MoMo: {(COSTS.paymentFee * 100).toFixed(1).replace(".", ",")}% số tiền qua cổng</li>
              <li>Vệ sinh, khử khuẩn: {formatVND(COSTS.cleaningPerRental)} mỗi lượt trả đồ</li>
              <li>Giá vốn vật tư bán kèm (than hoa, gas mini, túi lọc...): {COSTS.supplyCostRate * 100}% giá bán</li>
              {(Object.keys(COSTS.monthly) as (keyof typeof COSTS.monthly)[]).map((k) => (
                <li key={k}>
                  {FIXED_LABEL[k]}: {formatVND(COSTS.monthly[k])}/trạm/tháng
                </li>
              ))}
              <li>Quỹ dự phòng hỏng, mất đồ không thu được: {POLICY.reserveRate * 100}% doanh thu</li>
              <li>
                Gói bảo vệ {formatVND(POLICY.protection["pho-thong"])}–{formatVND(POLICY.protection["cao-cap"])} mỗi món, khoảng 35% đơn mua
                kèm. Phí trễ bằng giá thuê 1 ngày cho mỗi ngày trễ, trừ vào cọc.
              </li>
              <li className="font-medium">Cố định: {formatVND(MONTHLY_FIXED)}/trạm/tháng. Dựa trên phần tài chính của tiểu luận.</li>
            </ul>
          ) : null}
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-sm font-semibold">Tiền cọc (tách riêng, không phải doanh thu)</p>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-center">
              <Dep label="Đã nhận" value={stats.deposits.collected} />
              <Dep label="Đã hoàn" value={stats.deposits.refunded} />
              <Dep label="Đang giữ" value={stats.deposits.held} />
            </dl>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <Card title={`${monthMetric === "profit" ? "Lợi nhuận" : "Doanh thu"} từng trạm theo tháng`} right={<Toggle value={monthMetric} onChange={setMonthMetric} />}>
          <GroupedColumns
            groups={months.map((mo) => ({
              label: mo.label,
              values: mo.byStation.map((s) => ({ name: shortName(s.stationId), color: STATION_COLOR[s.stationId], value: s.money[monthMetric] })),
            }))}
            band={monthMetric === "profit" ? { from: 30_000_000, to: 70_000_000, label: "Mục tiêu 30–70 tr/trạm/tháng" } : undefined}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <ColorLegend items={stations.map((s) => ({ label: shortName(s.id), color: STATION_COLOR[s.id] }))} />
            <p className="text-[11px] text-slate-400">
              Số trên cột: triệu đồng{monthMetric === "profit" ? " · Nền xanh nhạt: mục tiêu 30–70 tr" : ""}
            </p>
          </div>
        </Card>

        <Card title="Tỷ trọng doanh thu theo trạm">
          <Donut
            centerLabel="tổng doanh thu"
            data={stats.byStation.map((s) => ({ label: shortName(s.stationId), value: s.money.revenue, color: STATION_COLOR[s.stationId] }))}
          />
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <Card title={`${lineMetric === "profit" ? "Lợi nhuận" : "Doanh thu"} từng trạm theo thời gian`} right={<Toggle value={lineMetric} onChange={setLineMetric} />}>
          <LineChart
            labels={stats.stationSeries.labels}
            series={stats.stationSeries.byStation.map((s) => ({ name: shortName(s.stationId), color: STATION_COLOR[s.stationId], values: s[lineMetric] }))}
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <ColorLegend items={stats.stationSeries.byStation.map((s) => ({ label: shortName(s.stationId), color: STATION_COLOR[s.stationId] }))} />
            <p className="text-[11px] text-slate-400">Mỗi điểm: {days <= 7 ? "1 ngày" : days <= 31 ? "3 ngày" : "1 tuần"}</p>
          </div>
        </Card>

        <Card title="Doanh thu đến từ đâu">
          <Donut
            centerLabel="doanh thu"
            data={[
              { label: "Tiền thuê đồ", value: m.rent, color: PALETTE[0] },
              { label: "Gói hội viên", value: m.membership, color: PALETTE[1] },
              { label: "Bán chéo vật tư", value: m.supplies, color: PALETTE[2] },
              { label: "Gói bảo vệ", value: m.protection, color: PALETTE[3] },
              { label: "Phí trễ & bồi thường", value: m.penalties, color: PALETTE[4] },
            ]}
          />
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <Card title="Hiệu quả từng trạm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Trạm</th>
                  <th className="py-2 pr-3 text-right font-medium">Doanh thu</th>
                  <th className="py-2 pr-3 text-right font-medium">Lợi nhuận</th>
                  <th className="py-2 pr-3 text-right font-medium">Đơn</th>
                  <th className="py-2 pr-3 font-medium">Công suất đồ</th>
                  <th className="py-2 text-right font-medium" title="Số lượt thuê mỗi tháng trên 100 hộ">
                    Lượt/100 hộ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.byStation.map((s) => (
                  <tr key={s.stationId}>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium">{getStation(s.stationId).name}</p>
                      <p className="text-[11px] text-slate-400">{getStation(s.stationId).households.toLocaleString("vi-VN")} hộ</p>
                    </td>
                    <td className="py-2.5 pr-3 text-right">{shortVND(s.money.revenue)}</td>
                    <td className={`py-2.5 pr-3 text-right font-semibold ${s.money.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      {shortVND(s.money.profit)}
                      <span className="block text-[11px] font-normal text-slate-400">
                        {s.money.revenue ? Math.round((s.money.profit / s.money.revenue) * 100) : 0}%
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-right">{s.orders}</td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <Bar value={s.utilization} />
                        <span className="w-9 text-right text-xs text-slate-500">{Math.round(s.utilization * 100)}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 text-right">{s.per100.toFixed(1).replace(".", ",")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Gợi ý tối ưu lợi nhuận">
          {stats.insights.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa đủ số liệu để gợi ý.</p>
          ) : (
            <ul className="space-y-2">
              {stats.insights.map((ins) => (
                <li
                  key={ins.title}
                  className={`rounded-xl border-l-4 p-3 text-sm ${
                    ins.tone === "good" ? "border-emerald-500 bg-emerald-50" : ins.tone === "warn" ? "border-amber-500 bg-amber-50" : "border-brand-500 bg-brand-50"
                  }`}
                >
                  <p className="font-semibold">{ins.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{ins.text}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <Card title="Đồ được thuê nhiều nhất">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Món đồ</th>
                  <th className="py-2 pr-3 text-right font-medium">Lượt</th>
                  <th className="py-2 pr-3 font-medium">Doanh thu</th>
                  <th className="py-2 pr-3 text-right font-medium">Công suất</th>
                  <th className="py-2 text-right font-medium" title="Số lần khách muốn thuê nhưng tủ hết đồ">
                    Hết đồ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topItems.slice(0, 10).map((x) => {
                  const item = getItem(x.itemId)!;
                  return (
                    <tr key={x.itemId}>
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-2">
                          <ItemPhoto item={item} size={32} className="size-8 shrink-0 rounded-lg" />
                          <span className="font-medium">{item.name}</span>
                        </div>
                      </td>
                      <td className="py-2 pr-3 text-right">{x.rentals}</td>
                      <td className="py-2 pr-3">
                        <div className="flex items-center gap-2">
                          <Bar value={x.revenue} max={maxItemRev} />
                          <span className="w-12 text-right text-xs text-slate-500">{shortVND(x.revenue)}</span>
                        </div>
                      </td>
                      <td className={`py-2 pr-3 text-right ${x.utilization > 0.6 ? "font-semibold text-brand-700" : x.utilization < 0.2 ? "text-slate-400" : ""}`}>
                        {Math.round(x.utilization * 100)}%
                      </td>
                      <td className={`py-2 text-right ${x.stockouts > 10 ? "font-semibold text-amber-600" : "text-slate-500"}`}>{x.stockouts || "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card title="Giờ cao điểm đặt đồ">
            <Heatmap rows={HEAT_DAYS} cols={HEAT_BLOCKS.map((h) => `${h}h`)} data={stats.heat} />
          </Card>
          <Card title="Số đơn theo khung giờ">
            <ColumnChart data={hourly} unit=" đơn" />
          </Card>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card title="Tiền thuê theo nhóm đồ">
          <Donut pie data={stats.byCategory.map((c, i) => ({ label: categories[i].name, value: c.revenue, color: CATEGORY_COLOR[i] }))} />
        </Card>
        <Card title="Khách trả tiền bằng gì">
          <Donut
            centerLabel="tiền thuê + hội viên"
            data={stats.byMethod.map((x) => ({ label: METHOD_LABEL[x.method], value: x.amount, color: METHOD_COLOR[x.method] }))}
          />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card title={`Quá hạn trả (${stats.overdue.length})`}>
          {stats.overdue.length === 0 ? (
            <p className="text-sm text-slate-500">Không có đơn nào quá hạn.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {stats.overdue.slice(0, 6).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 py-2">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {o.code} · {o.lines.map((l) => getItem(l.itemId)?.name).join(", ")}
                    </p>
                    <p className="text-xs text-slate-500">
                      {getStation(o.stationId).name} · hạn {o.dueAt ? formatTime(o.dueAt) : ""}
                      {o.customerName ? ` · ${o.customerName}` : ""}
                    </p>
                    {o.customerPhone ? (
                      <ContactButtons phone={o.customerPhone} message={`RentNear nhắc bạn: đơn ${o.code} đã quá hạn trả. Phí trễ tính theo ngày, trừ vào cọc. Quá ${POLICY.lostAfterDays} ngày đơn sẽ bị coi như mất.`} className="mt-1" />
                    ) : null}
                  </div>
                  <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                    {lateLabel(now - (o.dueAt ?? now))}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[11px] text-slate-400">
            Hệ thống tự nhắc khách qua Zalo OA trước hạn và mỗi ngày khi quá hạn. Quá {POLICY.lostAfterDays} ngày coi như mất, có thể nhờ
            ban quản lý tòa nhà liên hệ cư dân.
          </p>
        </Card>

        <Card title="Đơn mới nhất">
          <ul className="divide-y divide-slate-100 text-sm">
            {recent.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {o.source === "live" ? <span className="mr-1 rounded bg-amber-300 px-1 text-[10px] font-bold text-amber-950">MỚI</span> : null}
                    {o.code} · {o.lines.map((l) => getItem(l.itemId)?.name).join(", ")}
                  </p>
                  <p className="text-xs text-slate-500">
                    {o.customerName ? `${o.customerName} · ` : ""}
                    {getStation(o.stationId).name} · {formatTime(o.createdAt)}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-semibold">{formatVND(o.rentTotal)}</p>
                  <p className="text-[11px] text-slate-400">{STATUS_LABEL[o.status]}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Card({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/60">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

function Kpi({
  label,
  value,
  prev,
  hint,
  count,
  invert,
  tone,
}: {
  label: string;
  value: number;
  prev?: number;
  hint: string;
  count?: boolean;
  invert?: boolean;
  tone?: "good" | "bad";
}) {
  const delta = prev !== undefined && prev !== 0 ? (value - prev) / Math.abs(prev) : null;
  const up = delta !== null && delta >= 0;
  const good = invert ? !up : up;
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/60">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 font-display text-2xl font-bold ${tone === "good" ? "text-emerald-600" : tone === "bad" ? "text-rose-600" : "text-slate-900"}`}>
        {count ? value.toLocaleString("vi-VN") : shortVND(value)}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
        {delta !== null ? (
          <span className={`font-semibold ${good ? "text-emerald-600" : "text-rose-600"}`}>
            {up ? "▲" : "▼"} {Math.abs(Math.round(delta * 100))}%
          </span>
        ) : null}
        <span>{hint}</span>
      </div>
    </div>
  );
}

function Mini({ label, value, sub, warn }: { label: string; value: string; sub: string; warn?: boolean }) {
  return (
    <div className="rounded-xl bg-white px-3 py-2.5 shadow-sm ring-1 ring-slate-200/60">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className={`font-display text-lg font-semibold ${warn ? "text-amber-600" : ""}`}>{value}</p>
      <p className="text-[10px] text-slate-400">{sub}</p>
    </div>
  );
}

function Dep({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-slate-50 py-2">
      <dt className="text-[11px] text-slate-500">{label}</dt>
      <dd className="text-sm font-semibold">{shortVND(value)}</dd>
    </div>
  );
}

function lateLabel(ms: number) {
  const hours = Math.max(1, Math.round(ms / 3_600_000));
  if (ms >= POLICY.lostAfterDays * 86_400_000) return "coi như mất";
  return hours < 24 ? `trễ ${hours} giờ` : `trễ ${Math.floor(hours / 24)} ngày`;
}

function CostBreakdown({ m }: { m: Money }) {
  return (
    <Donut
      centerLabel="tổng chi phí"
      data={[
        { label: "Chia sẻ doanh thu BQL", value: m.share, color: PALETTE[0] },
        { label: "Vận hành & khấu hao", value: m.fixed, color: PALETTE[1] },
        { label: "Giá vốn vật tư bán kèm", value: m.supplyCost, color: PALETTE[2] },
        { label: "Vệ sinh & phí thanh toán", value: m.cleaning + m.fees, color: PALETTE[3] },
        { label: "Sửa chữa đồ", value: m.repairs, color: PALETTE[4] },
        { label: `Quỹ dự phòng hỏng, mất ${POLICY.reserveRate * 100}%`, value: m.reserve, color: PALETTE[5] },
      ]}
    />
  );
}

function Toggle({ value, onChange }: { value: Metric; onChange: (v: Metric) => void }) {
  return (
    <div className="flex rounded-full bg-slate-100 p-0.5 text-xs">
      {METRICS.map((x) => (
        <button
          key={x.key}
          type="button"
          onClick={() => onChange(x.key)}
          className={`rounded-full px-2.5 py-1 font-medium ${value === x.key ? "bg-white text-brand-800 shadow-sm" : "text-slate-500"}`}
        >
          {x.label}
        </button>
      ))}
    </div>
  );
}
