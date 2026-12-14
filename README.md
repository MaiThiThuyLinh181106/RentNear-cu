# RentNear – Demo trạm thuê đồ tiện ích chung cư

Web app mô phỏng Mini App của RentNear: xem đồ, đặt thuê, thanh toán (giả lập), quét QR mở tủ, trả đồ và hoàn cọc.
Thiết kế cho điện thoại; trên máy tính hiển thị trong khung rộng bằng điện thoại.

- **🔗 Dùng thử:** https://rentnear-umber.vercel.app
- **🗺️ Tìm tủ gần bạn (bản đồ 4 trạm):** https://rentnear-umber.vercel.app/tram
- **🛠️ Trang quản trị trạm:** https://rentnear-umber.vercel.app/admin
- **🖨️ In mã QR cho tủ:** https://rentnear-umber.vercel.app/admin/qr
- **📱 Mã QR mở link dùng thử (chèn vào slide):** [`public/qr/rentnear-qr.png`](public/qr/rentnear-qr.png) (xanh cyan đậm) và [`public/qr/rentnear-qr-den.png`](public/qr/rentnear-qr-den.png) (đen)

> **Bản demo:** không có thanh toán thật. Ví, tiền cọc và giao dịch ZaloPay/MoMo đều là giả lập.

## 4 trạm tủ ở Hà Nội

| Trạm | Trang của trạm |
| --- | --- |
| B1–B6 Nguyễn Cơ Thạch | `/tram/b1-b6` |
| Royal City | `/tram/royal-city` |
| Times City | `/tram/times-city` |
| Goldmark City | `/tram/goldmark-city` |

Mỗi trạm có 40 ngăn, đơn thuê và số đồ còn trống được tính riêng theo trạm.
Mã QR dán trên ngăn mở `/tram/<trạm>/tu/<số ngăn>`.
Tọa độ và vị trí đặt tủ trong tòa nhà là số liệu mẫu, sửa trong `src/lib/catalog.ts` (mảng `stations`).

Bản đồ dùng Leaflet với nền OpenStreetMap: miễn phí, không cần tài khoản hay API key.
Nút **Tìm tủ gần tôi** dùng định vị của trình duyệt để xếp các trạm theo khoảng cách.

## Giao diện

- Màu chủ đạo: bảng màu xanh lục lam (Cyan), khai báo trong `src/app/globals.css`
  (ví dụ `#0e7490` = rgb(14, 116, 144) cho thanh tiêu đề, `#06b6d4` = rgb(6, 182, 212) cho điểm nhấn).
- Font: Be Vietnam Pro cho tiêu đề, Inter cho nội dung (đều hỗ trợ tiếng Việt).

## Ảnh sản phẩm

Ảnh món đồ lấy từ [Unsplash](https://unsplash.com/license) (dùng miễn phí, kể cả mục đích thương mại, không bắt buộc ghi nguồn).
Ảnh được tải thẳng từ máy chủ ảnh của Unsplash theo đúng cỡ cần hiển thị.
Mã ảnh và tên tác giả nằm ở trường `photo` của từng món trong `src/lib/catalog.ts`; muốn đổi ảnh thì thay mã ảnh ở đó.

## Công nghệ

- Next.js (App Router) + TypeScript + Tailwind CSS, deploy trên **Vercel**
- PostgreSQL trên **Neon** (gói miễn phí), truy cập qua Drizzle ORM

## Chạy trên máy

```bash
npm install
npm run dev
```

Mở http://localhost:3000 (giao diện người dùng) và http://localhost:3000/admin (quản trị trạm).

Chưa có database thì app vẫn chạy bằng dữ liệu mẫu trong `src/lib/catalog.ts`.

Ví, đơn thuê, gói hội viên của người dùng thử được lưu ngay trên trình duyệt của họ (`src/lib/demo-store.ts`),
nên mỗi người có dữ liệu riêng và không cần database. Vào **Tài khoản → Làm lại demo** để bắt đầu lại.

## Kết nối database (Neon, miễn phí)

1. Tạo project tại https://console.neon.tech (chọn vùng Singapore cho gần Việt Nam).
2. Sao chép `.env.example` thành `.env.local`, dán chuỗi kết nối vào `DATABASE_URL`.
3. Tạo bảng và nạp dữ liệu mẫu:

```bash
npm run db:push   # tạo/cập nhật bảng theo src/db/schema.ts
npm run db:seed   # nạp danh mục đồ + 40 ngăn tủ (chạy lại để reset trạm)
```

## Deploy lên Vercel

1. Đẩy code lên GitHub.
2. Vào https://vercel.com → **Add New Project** → chọn repo → Deploy.
3. Trong **Settings → Environment Variables**, thêm `DATABASE_URL` (cùng giá trị như `.env.local`).
4. Link dạng `rentnear.vercel.app` có HTTPS sẵn (cần HTTPS để điện thoại cho mở camera quét QR).

## Cấu trúc

```
src/app/(app)/      các màn hình trong khung điện thoại (trang chủ, danh mục, chi tiết, combo, thanh toán, đơn thuê, ví, tài khoản)
src/app/admin/      bảng quản trị trạm và tủ
src/components/     thanh tiêu đề, thanh điều hướng, thẻ món đồ
src/lib/catalog.ts  danh mục đồ, giá, combo, gói hội viên, 4 trạm tủ
src/lib/station.ts  trạng thái từng ngăn tủ, khoảng cách đến trạm
src/components/StationMap.tsx  bản đồ Leaflet + OpenStreetMap
src/lib/lockers.ts  cách xếp đồ vào 40 ngăn tủ
src/lib/pricing.ts  cách tính tiền thuê, ưu đãi (lượt đầu miễn phí, combo, hội viên) và tiền cọc
src/lib/demo-store.ts  trạng thái demo của từng người xem: ví ảo, đơn thuê, giao dịch
src/db/             schema database và kết nối
scripts/seed.ts     nạp dữ liệu mẫu
```
