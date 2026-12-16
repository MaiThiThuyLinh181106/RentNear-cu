"use client";

import { formatVND, getItem, getStation } from "@/data/catalog";
import { allUsers, formatPhone } from "@/lib/stores/auth-store";
import {
  CLAIM_LABEL,
  formatTime,
  lateFeeAt,
  orderStationId,
  readAllAccounts,
  simulateOverdue,
  unlockAccount,
  type Claim,
  type Order,
} from "@/lib/stores/demo-store";
import { POLICY } from "@/data/policy";
import { ContactButtons, PhotoThumb, type ViewerData } from "./CustomerTools";

/**
 * Hai thẻ ở tab Bảo trì cho đơn thật của khách trên trình duyệt này:
 * khoản bồi thường cần liên hệ thu, và đơn đang thuê (nhắc trễ hạn, giả lập quá hạn để demo).
 */
export function CustomerCases({ now, onView }: { now: number; onView: (d: ViewerData) => void }) {
  const users = new Map(allUsers().map((u) => [u.id, u]));
  const accounts = readAllAccounts().map((a) => ({ ...a, user: users.get(a.userId) }));

  const claims = accounts
    .flatMap((a) => a.state.claims.map((c) => ({ a, c, order: a.state.orders.find((o) => o.id === c.orderId) })))
    .sort((x, y) => Number(isOpen(y.c)) - Number(isOpen(x.c)) || y.c.createdAt - x.c.createdAt);
  const locked = accounts.filter((a) => a.state.lockedAt);
  const renting = accounts
    .flatMap((a) => a.state.orders.filter((o) => o.status === "picked_up").map((o) => ({ a, o })))
    .sort((x, y) => (x.o.dueAt ?? 0) - (y.o.dueAt ?? 0));

  function view(a: (typeof accounts)[number], order: Order | undefined, itemId: string | null, note?: string) {
    const first = itemId ?? order?.lines[0]?.itemId ?? "";
    onView({
      title: order ? `Đơn ${order.code} · ${order.lines.map((l) => getItem(l.itemId)?.name).join(", ")}` : "Ảnh đơn thuê",
      itemId: first,
      pickupPhoto: order?.pickupPhoto ?? null,
      returnPhoto: order?.returnPhoto ?? null,
      idCard: a.user?.idCard?.photo ?? null,
      customerName: a.user?.name,
      customerPhone: a.user?.phone,
      note,
      message: order ? `RentNear xin chào ${a.user?.name ?? ""}, mình liên hệ về đơn ${order.code}.` : undefined,
    });
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
      <Section
        title="Bồi thường & liên hệ khách"
        sub="Khoản bồi thường sau khi chấm mức hỏng, hoặc khi quá hạn 3 ngày chưa trả. Khách thấy khoản cần trả trong mục Đơn thuê. Trả hết thì tài khoản tự mở khoá."
      >
        {claims.length === 0 && locked.length === 0 ? (
          <Empty text="Chưa có khoản bồi thường nào. Thử chấm mức hỏng một món ở hàng chờ kiểm tra, hoặc giả lập quá hạn ở thẻ bên cạnh." />
        ) : (
          <ul className="space-y-2">
            {claims.slice(0, 10).map(({ a, c, order }) => (
              <li key={c.id} className={`rounded-xl border p-3 ${isOpen(c) ? "border-rose-200 bg-rose-50/50" : "border-slate-200"}`}>
                <div className="flex gap-3">
                  {order ? (
                    <button type="button" onClick={() => view(a, order, c.itemId, c.note)} className="shrink-0" aria-label="Xem ảnh đơn thuê">
                      <PhotoThumb photo={order.returnPhoto ?? order.pickupPhoto} itemId={c.itemId ?? order.lines[0].itemId} size={48} className="size-12 rounded-lg" />
                    </button>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">
                        {CLAIM_LABEL[c.kind]} · đơn {c.orderCode}
                      </p>
                      <ClaimStatus c={c} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {a.user?.name ?? "Khách"} {a.user ? `· ${formatPhone(a.user.phone)}` : ""} · {formatTime(c.createdAt)}
                    </p>
                    <p className="text-xs text-slate-500">{c.note}</p>
                  </div>
                </div>
                {a.user ? (
                  <ContactButtons
                    phone={a.user.phone}
                    message={
                      isOpen(c)
                        ? `RentNear xin chào ${a.user.name}, đơn ${c.orderCode} có khoản bồi thường ${formatVND(c.amount)} (${CLAIM_LABEL[c.kind].toLowerCase()}). Bạn có thể thanh toán trong mục Đơn thuê của app.`
                        : undefined
                    }
                    className="mt-2"
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {locked.length ? (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="text-sm font-semibold">Tài khoản đang bị khoá</p>
            <ul className="mt-1 space-y-1.5">
              {locked.map((a) => (
                <li key={a.userId} className="flex items-center justify-between gap-2 text-xs">
                  <span className="min-w-0 text-slate-600">
                    🔒 {a.user?.name ?? "Khách"} · {a.state.lockReason}
                  </span>
                  <button
                    type="button"
                    onClick={() => unlockAccount(a.userId)}
                    className="shrink-0 rounded-full bg-white px-3 py-1 font-semibold text-slate-700 ring-1 ring-slate-300"
                  >
                    Mở khoá
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Section>

      <Section
        title="Khách đang thuê"
        sub={`Hệ thống nhắc khách qua Zalo OA trước hạn và mỗi ngày khi quá hạn. Quá ${POLICY.lostAfterDays} ngày coi như mất: giữ cọc, tính phần chênh đến giá trị món, khoá tài khoản. Có thể nhờ ban quản lý tòa nhà liên hệ cư dân.`}
      >
        {renting.length === 0 ? (
          <Empty text="Không có khách nào đang giữ đồ. Đăng nhập tài khoản khách, thuê và lấy đồ để thử." />
        ) : (
          <ul className="space-y-2">
            {renting.map(({ a, o }) => {
              const late = lateFeeAt(o, now);
              const names = o.lines.map((l) => getItem(l.itemId)?.name).join(", ");
              return (
                <li key={o.id} className={`rounded-xl border p-3 ${late.days ? "border-rose-200" : "border-slate-200"}`}>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => view(a, o, null)} className="shrink-0" aria-label="Xem ảnh lúc nhận">
                      <PhotoThumb photo={o.pickupPhoto} itemId={o.lines[0].itemId} size={48} className="size-12 rounded-lg" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {o.code} · {names}
                      </p>
                      <p className="text-xs text-slate-500">
                        {a.user?.name ?? "Khách"} · {getStation(orderStationId(o)).name} · hạn {o.dueAt ? formatTime(o.dueAt) : ""}
                      </p>
                      <p className={`text-xs ${late.days ? "font-medium text-rose-600" : "text-emerald-600"}`}>
                        {late.days ? `Quá hạn ${late.days} ngày · phí trễ tạm tính ${formatVND(late.fee)}` : "Còn trong hạn"}
                      </p>
                    </div>
                  </div>
                  {a.user ? (
                    <ContactButtons
                      phone={a.user.phone}
                      message={
                        late.days
                          ? `RentNear nhắc bạn: đơn ${o.code} (${names}) đã quá hạn ${late.days} ngày, phí trễ tạm tính ${formatVND(late.fee)}. Quá ${POLICY.lostAfterDays} ngày đơn sẽ bị coi như mất.`
                          : `RentNear nhắc bạn trả ${names} (đơn ${o.code}) trước ${o.dueAt ? formatTime(o.dueAt) : ""} để được hoàn cọc ngay.`
                      }
                      className="mt-2"
                    />
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-1.5 border-t border-dashed border-slate-200 pt-2 text-[11px]">
                    <span className="text-slate-400">Demo:</span>
                    <button type="button" onClick={() => simulateOverdue(a.userId, o.id, 1)} className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 ring-1 ring-amber-200">
                      Giả lập trễ 1 ngày
                    </button>
                    <button
                      type="button"
                      onClick={() => simulateOverdue(a.userId, o.id, POLICY.lostAfterDays + 1)}
                      className="rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 ring-1 ring-rose-200"
                    >
                      Giả lập quá hạn {POLICY.lostAfterDays + 1} ngày (coi như mất)
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </div>
  );
}

function isOpen(c: Claim) {
  return c.paidAt === null && !c.waived && c.amount > 0;
}

function ClaimStatus({ c }: { c: Claim }) {
  const [text, style] = c.waived
    ? ["Miễn, có gói bảo vệ", "bg-brand-50 text-brand-700"]
    : c.amount === 0
      ? ["Không phát sinh", "bg-slate-100 text-slate-500"]
      : c.paidAt
        ? [`Đã thu ${formatVND(c.amount)}`, "bg-emerald-50 text-emerald-700"]
        : [`Chờ thu ${formatVND(c.amount)}`, "bg-rose-100 text-rose-700"];
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${style}`}>{text}</span>;
}

function Section({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/60">
      <h2 className="font-display text-base font-semibold">{title}</h2>
      <p className="mb-3 mt-0.5 text-xs text-slate-500">{sub}</p>
      {children}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">{text}</p>;
}
