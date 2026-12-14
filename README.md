# RentNear – Demo trạm thuê đồ tiện ích chung cư

Web app mô phỏng Mini App của RentNear: xem đồ, đặt thuê, thanh toán (giả lập), quét QR mở tủ, trả đồ và hoàn cọc.
Thiết kế cho điện thoại; trên máy tính hiển thị trong khung rộng bằng điện thoại.

- **🔗 Dùng thử:** https://rentnear-umber.vercel.app
- **🛠️ Trang quản trị trạm:** https://rentnear-umber.vercel.app/admin

> **Bản demo:** không có thanh toán thật. Ví, tiền cọc và giao dịch ZaloPay/MoMo đều là giả lập.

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
src/app/(app)/      các màn hình trong khung điện thoại (trang chủ, danh mục, chi tiết, đơn thuê, ví, tài khoản)
src/app/admin/      bảng quản trị trạm và tủ
src/components/     thanh tiêu đề, thanh điều hướng, thẻ món đồ
src/lib/catalog.ts  danh mục đồ, giá, combo, gói hội viên
src/lib/lockers.ts  cách xếp đồ vào 40 ngăn tủ
src/db/             schema database và kết nối
scripts/seed.ts     nạp dữ liệu mẫu
```
