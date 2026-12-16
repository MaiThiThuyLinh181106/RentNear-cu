import type { Metadata } from "next";
import Link from "next/link";
import { formatVND, items } from "@/data/catalog";
import { DAMAGE_LEVELS, DEPOSIT_TIERS, POLICY } from "@/data/policy";

export const metadata: Metadata = { title: "RentNear – Chính sách cọc, hỏng và mất đồ" };

/** Trang công khai: khách đọc được cả khi chưa đăng nhập (liên kết từ màn đăng ký và thanh toán). */
export default function PolicyPage() {
  const sorted = [...items].sort((a, b) => b.retailPrice - a.retailPrice);
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-slate-50 shadow-xl md:my-6 md:min-h-[calc(100dvh-3rem)] md:rounded-[2rem]">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur md:rounded-t-[2rem]">
        <Link href="/" className="text-sm font-medium text-brand-700">
          ‹ RentNear
        </Link>
        <h1 className="font-display text-base font-semibold">Chính sách cọc, hỏng và mất đồ</h1>
      </header>

      <main className="flex flex-col gap-3 p-4 text-sm leading-relaxed text-slate-700">
        <p className="rounded-2xl bg-brand-50 p-4 text-brand-900">
          Trả đồ là hoàn cọc ngay. Nếu đồ hỏng, nhân viên kiểm tra và liên hệ bạn để bồi thường sau. Riêng trường hợp không trả đồ,
          RentNear giữ cọc vì lúc đó đồ chưa về tủ.
        </p>

        <Section title="1. Tiền cọc theo giá trị từng món">
          <p>Món càng đắt thì cọc càng gần giá trị món. Cọc được làm tròn tới 50.000đ.</p>
          <table className="mt-2 w-full text-left text-xs">
            <thead className="text-gray-500">
              <tr>
                <th className="py-1 font-medium">Giá trị món</th>
                <th className="py-1 text-right font-medium">Cọc</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {DEPOSIT_TIERS.map((t) => (
                <tr key={t.label}>
                  <td className="py-1.5">{t.label}</td>
                  <td className="py-1.5 text-right font-semibold">{Math.round(t.rate * 100)}% giá trị</td>
                </tr>
              ))}
            </tbody>
          </table>
          <details className="mt-2 text-xs">
            <summary className="cursor-pointer font-medium text-brand-700">Xem cọc của từng món</summary>
            <table className="mt-2 w-full text-left">
              <thead className="text-gray-500">
                <tr>
                  <th className="py-1 font-medium">Món</th>
                  <th className="py-1 text-right font-medium">Giá trị</th>
                  <th className="py-1 text-right font-medium">Cọc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sorted.map((i) => (
                  <tr key={i.id}>
                    <td className="py-1.5 pr-2">{i.name}</td>
                    <td className="py-1.5 text-right text-gray-500">{formatVND(i.retailPrice)}</td>
                    <td className="py-1.5 text-right font-semibold">{formatVND(i.deposit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </Section>

        <Section title="2. Xác minh khách thuê">
          <ul className="list-disc space-y-1 pl-5">
            <li>Mọi tài khoản xác minh số điện thoại bằng mã OTP.</li>
            <li>Thuê món có giá trị trên {formatVND(POLICY.idCheckOver)}: chụp thêm CCCD, một lần cho mỗi tài khoản.</li>
            <li>
              Tài khoản mới chỉ thuê {POLICY.newAccountMaxItems} món một lúc. Sau lần trả đúng hạn đầu tiên, bạn thuê được nhiều món
              và combo.
            </li>
            <li>Ảnh chụp lúc lấy và lúc trả đồ là bằng chứng tình trạng đồ khi có tranh chấp.</li>
          </ul>
        </Section>

        <Section title="3. Bảng phí hỏng đồ">
          <ul className="space-y-2">
            {DAMAGE_LEVELS.map((d) => (
              <li key={d.level} className="rounded-xl border border-gray-200 p-3">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">{d.label}</span>
                  <span className="shrink-0 font-semibold text-brand-700">{d.fee}</span>
                </div>
                <p className="mt-0.5 text-xs text-gray-500">Ví dụ: {d.example}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-gray-500">
            Nhân viên chấm mức hỏng sau khi kiểm tra đồ, đối chiếu với ảnh lúc lấy và lúc trả. Hỏng nặng: RentNear thu tối đa bằng
            giá trị món, đã tính phần cọc đã hoàn.
          </p>
        </Section>

        <Section title="4. Trả trễ và không trả đồ">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Được trễ {POLICY.lateGraceHours} giờ không tính phí. Sau đó, mỗi ngày trễ tính bằng giá thuê 1 ngày của món, trừ vào cọc
              khi trả.
            </li>
            <li>RentNear nhắc bạn qua tin nhắn Zalo OA trước hạn và mỗi ngày khi đã quá hạn.</li>
            <li>
              Quá {POLICY.lostAfterDays} ngày chưa trả: coi như mất. RentNear giữ toàn bộ cọc, thu phần chênh đến giá trị món và khoá
              tài khoản cho tới khi thanh toán xong.
            </li>
            <li>Trạm đặt trong chung cư, nên RentNear có thể phối hợp ban quản lý tòa nhà để liên hệ cư dân.</li>
          </ul>
        </Section>

        <Section title="5. Gói bảo vệ">
          <p>
            Thêm {formatVND(POLICY.protection["pho-thong"])} mỗi món phổ thông, {formatVND(POLICY.protection["cao-cap"])} mỗi món cao
            cấp, mỗi lượt thuê. Mua gói thì được miễn phí khi đồ hỏng nhẹ. Hỏng nặng và mất đồ vẫn tính theo bảng phí.
          </p>
        </Section>

        <Section title="6. Dữ liệu cá nhân">
          <p>
            RentNear lưu số điện thoại, và ảnh CCCD khi bạn thuê món trên 1 triệu, chỉ để liên hệ bồi thường khi có hỏng, mất đồ,
            theo Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân. Bạn đồng ý điều này khi tạo tài khoản.
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Bản demo: dữ liệu và ảnh chỉ lưu trên trình duyệt của bạn, không gửi lên máy chủ.
          </p>
        </Section>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="mb-2 font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}
