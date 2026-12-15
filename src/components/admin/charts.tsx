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

/** Thanh xếp chồng nhiều phần (cơ cấu). */
export function StackBar({ parts }: { parts: { value: number; className: string; label: string }[] }) {
  const total = parts.reduce((n, p) => n + p.value, 0) || 1;
  return (
    <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
      {parts.map((p) => (
        <div key={p.label} className={p.className} style={{ width: `${(p.value / total) * 100}%` }} title={`${p.label}: ${Math.round((p.value / total) * 100)}%`} />
      ))}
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
