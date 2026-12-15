/** Biểu đồ SVG gọn nhẹ cho trang quản trị (không cần thư viện ngoài). */

export function shortVND(n: number) {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (a >= 1_000_000_000) return `${sign}${(a / 1e9).toFixed(1).replace(".", ",")} tỷ`;
  if (a >= 1_000_000) return `${sign}${(a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(".", ",")} tr`;
  if (a >= 1_000) return `${sign}${Math.round(a / 1e3)}k`;
  return `${sign}${a}`;
}

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

/** Cột doanh thu và chi phí theo từng mốc, đường lợi nhuận vẽ chồng lên. */
export function MoneyChart({ data }: { data: { label: string; revenue: number; cost: number; profit: number }[] }) {
  const W = 680;
  const H = 240;
  const pad = { l: 46, r: 10, t: 12, b: 26 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const max = niceMax(Math.max(1, ...data.map((d) => Math.max(d.revenue, d.cost))));
  const min = Math.min(0, ...data.map((d) => d.profit));
  const lo = min < 0 ? -niceMax(-min) : 0;
  const range = max - lo;
  const y = (v: number) => pad.t + innerH - ((v - lo) / range) * innerH;
  const slot = innerW / Math.max(1, data.length);
  const bw = Math.max(2, Math.min(18, slot * 0.32));
  const ticks = Array.from({ length: 5 }, (_, i) => lo + (range * i) / 4);
  const every = Math.ceil(data.length / 10);
  const line = data.map((d, i) => `${i ? "L" : "M"}${pad.l + slot * i + slot / 2},${y(d.profit)}`).join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Biểu đồ doanh thu, chi phí và lợi nhuận">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#94a3b8" : "#e2e8f0"} strokeDasharray={t === 0 ? undefined : "3 3"} />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="fill-slate-400 text-[10px]">
            {shortVND(t)}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const x = pad.l + slot * i + slot / 2;
        return (
          <g key={i}>
            <title>{`${d.label}: doanh thu ${shortVND(d.revenue)}, chi phí ${shortVND(d.cost)}, lợi nhuận ${shortVND(d.profit)}`}</title>
            <rect x={x - bw - 1} y={y(d.revenue)} width={bw} height={Math.max(0, y(0) - y(d.revenue))} rx={2} className="fill-brand-500" />
            <rect x={x + 1} y={y(d.cost)} width={bw} height={Math.max(0, y(0) - y(d.cost))} rx={2} className="fill-slate-300" />
            {i % every === 0 ? (
              <text x={x} y={H - 8} textAnchor="middle" className="fill-slate-400 text-[10px]">
                {d.label}
              </text>
            ) : null}
          </g>
        );
      })}
      <path d={line} fill="none" stroke="#f59e0b" strokeWidth={2.5} strokeLinejoin="round" />
      {data.map((d, i) => (
        <circle key={i} cx={pad.l + slot * i + slot / 2} cy={y(d.profit)} r={data.length > 40 ? 1.5 : 3} fill="#fff" stroke="#f59e0b" strokeWidth={2} />
      ))}
    </svg>
  );
}

export function Legend({ items }: { items: { label: string; className: string }[] }) {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-sm ${it.className}`} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

/** Thanh ngang tỉ lệ, dùng trong bảng. */
export function Bar({ value, max = 1, className = "bg-brand-500" }: { value: number; max?: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${className}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Bản đồ nhiệt: hàng là thứ trong tuần, cột là khung giờ. */
export function Heatmap({ rows, cols, data }: { rows: string[]; cols: string[]; data: number[][] }) {
  const max = Math.max(1, ...data.flat());
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-1 text-[10px]">
        <thead>
          <tr>
            <th />
            {cols.map((c) => (
              <th key={c} className="font-medium text-slate-400">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r}>
              <th className="pr-1 text-left font-medium text-slate-500">{r}</th>
              {data[i].map((n, j) => {
                const t = n / max;
                return (
                  <td
                    key={j}
                    title={`${r} ${cols[j]}: ${n} đơn`}
                    className="h-7 min-w-7 rounded-md text-center font-semibold"
                    style={{
                      background: `rgba(8, 145, 178, ${0.06 + t * 0.9})`,
                      color: t > 0.55 ? "#fff" : "#155e75",
                    }}
                  >
                    {n || ""}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bảng màu dùng chung cho các biểu đồ nhiều nhóm (đã kiểm tra tương phản
   và phân biệt cho người mù màu). Mỗi trạm luôn giữ một màu cố định.    */
/* ------------------------------------------------------------------ */

export const PALETTE = ["#0891b2", "#f47230", "#6a4ce2", "#f2a600", "#ee7fac", "#008a17"];

export const STATION_COLOR: Record<string, string> = {
  "b1-b6": PALETTE[0],
  "royal-city": PALETTE[1],
  "times-city": PALETTE[2],
  "goldmark-city": PALETTE[3],
};

export type Slice = { label: string; value: number; color: string };

/** Chú thích màu cho các biểu đồ dùng mã màu trực tiếp. */
export function ColorLegend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-1.5">
          <span className="size-2.5 shrink-0 rounded-sm" style={{ background: it.color }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}

function arcPath(cx: number, cy: number, r: number, ri: number, a0: number, a1: number) {
  const p = (a: number, rr: number) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = p(a0, r);
  const [x1, y1] = p(a1, r);
  if (ri <= 0) return `M${cx},${cy} L${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} Z`;
  const [x2, y2] = p(a1, ri);
  const [x3, y3] = p(a0, ri);
  return `M${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${ri},${ri} 0 ${large} 0 ${x3},${y3} Z`;
}

/**
 * Biểu đồ tròn (pie) hoặc bánh vòng (donut), kèm bảng chú thích ghi rõ giá trị và phần trăm
 * để không phải đoán bằng màu.
 */
export function Donut({
  data,
  pie = false,
  centerLabel,
  format = shortVND,
}: {
  data: Slice[];
  pie?: boolean;
  centerLabel?: string;
  format?: (n: number) => string;
}) {
  const S = 160;
  const c = S / 2;
  const r = 76;
  const ri = pie ? 0 : 48;
  const shown = data.filter((d) => d.value > 0);
  const total = shown.reduce((n, d) => n + d.value, 0);
  let a = -Math.PI / 2;
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <svg viewBox={`0 0 ${S} ${S}`} className="size-36 shrink-0 sm:size-40" role="img" aria-label={centerLabel ?? "Biểu đồ tỷ trọng"}>
        {total === 0 ? <circle cx={c} cy={c} r={r} fill="#f1f5f9" /> : null}
        {shown.length === 1 ? (
          <g>
            <title>{`${shown[0].label}: ${format(shown[0].value)} (100%)`}</title>
            <circle cx={c} cy={c} r={pie ? r : (r + ri) / 2} fill={pie ? shown[0].color : "none"} stroke={pie ? undefined : shown[0].color} strokeWidth={pie ? undefined : r - ri} />
          </g>
        ) : (
          shown.map((d) => {
            const a0 = a;
            const a1 = a + (d.value / total) * Math.PI * 2;
            a = a1;
            return (
              <path key={d.label} d={arcPath(c, c, r, ri, a0, a1)} fill={d.color} stroke="#fff" strokeWidth={2} strokeLinejoin="round">
                <title>{`${d.label}: ${format(d.value)} (${pct(d.value)}%)`}</title>
              </path>
            );
          })
        )}
        {!pie && total > 0 ? (
          <>
            <text x={c} y={c - 2} textAnchor="middle" className="fill-slate-900 font-display text-[18px] font-bold">
              {format(total)}
            </text>
            {centerLabel ? (
              <text x={c} y={c + 15} textAnchor="middle" className="fill-slate-400 text-[10px]">
                {centerLabel}
              </text>
            ) : null}
          </>
        ) : null}
      </svg>
      <ul className="w-full min-w-0 space-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.label} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-slate-600">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: d.color }} />
              <span className="truncate">{d.label}</span>
            </span>
            <span className="shrink-0 tabular-nums">
              <span className="font-medium">{format(d.value)}</span>
              <span className="ml-1.5 inline-block w-9 text-right text-xs text-slate-400">{pct(d.value)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Đường cho nhiều nhóm trên cùng một trục (ví dụ doanh thu từng trạm theo thời gian). */
export function LineChart({
  labels,
  series,
  format = shortVND,
}: {
  labels: string[];
  series: { name: string; color: string; values: number[] }[];
  format?: (n: number) => string;
}) {
  const W = 440;
  const H = 220;
  const pad = { l: 40, r: 10, t: 10, b: 24 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const n = labels.length;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const x = (i: number) => pad.l + (n <= 1 ? innerW / 2 : (innerW * i) / (n - 1));
  const y = (v: number) => pad.t + innerH - (v / max) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const every = Math.ceil(n / 7);
  const step = n <= 1 ? innerW : innerW / (n - 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Biểu đồ đường">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#94a3b8" : "#e2e8f0"} strokeDasharray={t === 0 ? undefined : "3 3"} />
          <text x={pad.l - 6} y={y(t) + 3.5} textAnchor="end" className="fill-slate-400 text-[10px]">
            {format(t)}
          </text>
        </g>
      ))}
      {labels.map((l, i) =>
        i % every === 0 || i === n - 1 ? (
          <text key={i} x={x(i)} y={H - 7} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-slate-400 text-[10px]">
            {l}
          </text>
        ) : null,
      )}
      {series.map((s) => (
        <g key={s.name}>
          <path
            d={s.values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ")}
            fill="none"
            stroke={s.color}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {s.values.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={n > 16 ? 0 : 3} fill={s.color} stroke="#fff" strokeWidth={1.5} />
          ))}
        </g>
      ))}
      {/* Vùng rê chuột: mỗi mốc thời gian hiện giá trị của tất cả các nhóm */}
      {labels.map((l, i) => (
        <rect key={i} x={x(i) - step / 2} y={pad.t} width={step} height={innerH} fill="transparent">
          <title>{`${l}\n${series.map((s) => `${s.name}: ${format(s.values[i] ?? 0)}`).join("\n")}`}</title>
        </rect>
      ))}
    </svg>
  );
}

/**
 * Cột nhóm: mỗi nhóm (ví dụ một tháng) có một cột cho từng trạm.
 * `band` tô nền nhạt một khoảng giá trị tham chiếu (ví dụ mục tiêu 30–70 triệu); chú thích đặt dưới biểu đồ.
 */
export function GroupedColumns({
  groups,
  band,
  format = shortVND,
}: {
  groups: { label: string; values: { name: string; color: string; value: number }[] }[];
  band?: { from: number; to: number; label: string };
  format?: (n: number) => string;
}) {
  const W = 440;
  const H = 230;
  const pad = { l: 40, r: 8, t: 16, b: 24 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const all = groups.flatMap((g) => g.values.map((v) => v.value));
  const max = niceMax(Math.max(1, band?.to ?? 0, ...all));
  const lo = Math.min(0, ...all);
  const low = lo < 0 ? -niceMax(-lo) : 0;
  const range = max - low;
  const y = (v: number) => pad.t + innerH - ((v - low) / range) * innerH;
  const slot = innerW / Math.max(1, groups.length);
  const per = Math.max(1, groups[0]?.values.length ?? 1);
  const gap = 2;
  const bw = Math.min(26, (slot * 0.78 - gap * (per - 1)) / per);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => low + t * range);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Biểu đồ cột nhóm">
      {band ? (
        <g>
          <title>{band.label}</title>
          <rect x={pad.l} y={y(band.to)} width={innerW} height={y(band.from) - y(band.to)} fill="#cffafe" fillOpacity={0.55} />
        </g>
      ) : null}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#94a3b8" : "#e2e8f0"} strokeDasharray={t === 0 ? undefined : "3 3"} />
          <text x={pad.l - 6} y={y(t) + 3.5} textAnchor="end" className="fill-slate-400 text-[10px]">
            {format(t)}
          </text>
        </g>
      ))}
      {groups.map((g, gi) => {
        const start = pad.l + slot * gi + (slot - (bw * per + gap * (per - 1))) / 2;
        return (
          <g key={g.label}>
            {g.values.map((v, vi) => {
              const bx = start + vi * (bw + gap);
              const top = Math.min(y(v.value), y(0));
              const h = Math.abs(y(0) - y(v.value));
              return (
                <g key={v.name}>
                  <title>{`${g.label} · ${v.name}: ${format(v.value)}`}</title>
                  <rect x={bx} y={top} width={bw} height={Math.max(1, h)} rx={3} fill={v.color} />
                  {bw >= 16 ? (
                    <text x={bx + bw / 2} y={top - 3} textAnchor="middle" className="fill-slate-600 text-[8.5px] font-medium">
                      {format(v.value).replace(" tr", "")}
                    </text>
                  ) : null}
                </g>
              );
            })}
            <text x={pad.l + slot * gi + slot / 2} y={H - 7} textAnchor="middle" className="fill-slate-500 text-[10px] font-medium">
              {g.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Cột đơn giản một nhóm (ví dụ số đơn theo khung giờ); cột cao nhất được tô đậm. */
export function ColumnChart({ data, unit = "" }: { data: { label: string; value: number }[]; unit?: string }) {
  const W = 440;
  const H = 180;
  const pad = { l: 34, r: 6, t: 16, b: 22 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const top = Math.max(1, ...data.map((d) => d.value));
  const max = niceMax(top);
  const y = (v: number) => pad.t + innerH - (v / max) * innerH;
  const slot = innerW / Math.max(1, data.length);
  const bw = Math.min(30, slot * 0.66);
  const ticks = [0, 0.5, 1].map((t) => t * max);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Biểu đồ cột">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? "#94a3b8" : "#e2e8f0"} strokeDasharray={t === 0 ? undefined : "3 3"} />
          <text x={pad.l - 6} y={y(t) + 3.5} textAnchor="end" className="fill-slate-400 text-[10px]">
            {Math.round(t).toLocaleString("vi-VN")}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = pad.l + slot * i + slot / 2;
        const peak = d.value === top;
        return (
          <g key={d.label}>
            <title>{`${d.label}: ${d.value.toLocaleString("vi-VN")}${unit}`}</title>
            <rect x={cx - bw / 2} y={y(d.value)} width={bw} height={Math.max(1, y(0) - y(d.value))} rx={3} fill={peak ? "#0e7490" : "#67e8f9"} />
            {peak ? (
              <text x={cx} y={y(d.value) - 4} textAnchor="middle" className="fill-slate-700 text-[10px] font-semibold">
                {d.value.toLocaleString("vi-VN")}
              </text>
            ) : null}
            <text x={cx} y={H - 7} textAnchor="middle" className="fill-slate-400 text-[10px]">
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
