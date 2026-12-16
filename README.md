# RentNear – Demo trạm thuê đồ tiện ích chung cư

Web app mô phỏng Mini App của RentNear: xem đồ, đặt thuê, thanh toán (giả lập), quét QR mở tủ, trả đồ và hoàn cọc.
Thiết kế cho điện thoại; trên máy tính hiển thị trong khung rộng bằng điện thoại.

- **🔗 Dùng thử:** https://rentnear-umber.vercel.app
- **🗺️ Tìm tủ gần bạn (bản đồ 4 trạm):** https://rentnear-umber.vercel.app/tram
- **🔐 Đăng nhập / đăng ký:** https://rentnear-umber.vercel.app/dang-nhap
- **🛠️ Trang quản trị (Admin):** https://rentnear-umber.vercel.app/admin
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
Tọa độ và vị trí đặt tủ trong tòa nhà là số liệu mẫu, sửa trong `src/data/catalog.ts` (mảng `stations`).

Bản đồ dùng Leaflet với nền OpenStreetMap: miễn phí, không cần tài khoản hay API key.
Nút **Tìm tủ gần tôi** dùng định vị của trình duyệt để xếp các trạm theo khoảng cách.

## Đăng nhập bằng tên và số điện thoại

- Khách đăng ký bằng họ tên + số điện thoại di động Việt Nam, sau đó nhập mã OTP 6 số.
- **OTP là giả lập:** mã hiện ngay trên màn hình như một tin nhắn SMS, không gửi tin nhắn thật.
- Mỗi tài khoản có ví ảo, đơn thuê và lịch sử riêng. Tài khoản lưu trong trình duyệt (localStorage),
  nên đổi máy hoặc trình duyệt khác thì phải đăng ký lại.

## Chính sách cọc, hỏng và mất đồ

Bảng phí công khai ở trang `/chinh-sach` (đọc được cả khi chưa đăng nhập). Các con số nằm trong `src/data/policy.ts`.

- **Cọc theo giá trị món:** dưới 1 triệu cọc 50%, 1–3 triệu cọc 60%, từ 3 triệu cọc 80% (máy chiếu 4 triệu, máy ảnh 12 triệu).
- **Xác minh:** OTP số điện thoại khi đăng ký. Món trên 1 triệu chụp thêm CCCD một lần (bản demo: ảnh chỉ lưu trên trình duyệt). Khi đăng ký, khách đồng ý bồi thường theo bảng phí và cho lưu số điện thoại, ảnh CCCD chỉ để liên hệ bồi thường (Nghị định 13/2023/NĐ-CP).
- **Tài khoản mới** thuê 1 món một lúc, cho tới lần trả đúng hạn đầu tiên.
- **Trả đồ là hoàn cọc ngay.** Trễ hạn: sau 1 giờ ân hạn, mỗi ngày trễ tính bằng giá thuê 1 ngày, trừ vào cọc.
- **Quá 3 ngày chưa trả:** coi như mất, giữ toàn bộ cọc, thu phần chênh đến giá trị món, khoá tài khoản tới khi trả xong.
- **Hỏng đồ:** nhân viên chấm mức ở tab Bảo trì. Hao mòn miễn phí, hỏng nhẹ 10/20/30% cọc, hỏng nặng tối đa bằng giá trị món. Khách thấy khoản cần trả trong mục Đơn thuê.
- **Gói bảo vệ** 5.000đ (phổ thông) hoặc 10.000đ (cao cấp) mỗi món mỗi lượt: miễn phí khi hỏng nhẹ.
- **Quỹ dự phòng** 4% doanh thu, tính vào chi phí ở trang Tổng quan.
- Ví demo bắt đầu với 5.000.000đ để đủ cọc món đắt.

Thử quy trình trễ hạn: tài khoản khách thuê và lấy đồ, rồi đăng nhập Admin (cùng trình duyệt), tab Bảo trì, thẻ "Khách đang thuê" có nút giả lập trễ 1 ngày hoặc quá hạn 4 ngày. Bấm ảnh ở hàng chờ kiểm tra để xem ảnh lúc nhận, lúc trả và gọi, nhắn tin, Zalo cho khách.

## Trang quản trị (Admin)

Vào `/admin`, đăng nhập bằng số **0900 000 000** (OTP cũng hiện trên màn hình). Có 3 tab:

1. **Tổng quan:** tiền vào (tiền thuê, gói hội viên, bán chéo vật tư), tiền ra (chia sẻ 15% cho BQL,
   phí cổng thanh toán 1,1%, vệ sinh 8.000đ/lượt, giá vốn vật tư 60%, chi phí cố định 13,4 triệu/trạm/tháng,
   sửa chữa), lợi nhuận, so sánh kỳ trước; tiền cọc tách riêng khỏi doanh thu; tỷ lệ sử dụng đồ, trạm và
   món thuê nhiều nhất, giờ cao điểm, đơn quá hạn và gợi ý tối ưu lợi nhuận. Lọc theo 7/30/90 ngày và theo trạm.
   Biểu đồ: cột doanh thu/chi phí kèm đường lợi nhuận, cột nhóm lợi nhuận từng trạm theo tháng (nền mục tiêu
   30–70 triệu), đường doanh thu/lợi nhuận từng trạm, bánh vòng tỷ trọng doanh thu theo trạm, nguồn doanh thu,
   cơ cấu chi phí và cách thanh toán, biểu đồ tròn theo nhóm đồ, cột số đơn theo khung giờ và bản đồ nhiệt.
2. **Vận hành trạm:** sơ đồ 40 ngăn của từng trạm, ngăn đang cho thuê, trống hoặc tạm khoá.
3. **Bảo trì:** hàng chờ kiểm tra đồ sau khi trả, đồ đang sửa, lịch bảo dưỡng theo số lượt thuê
   (ví dụ máy chiếu sau 15 lượt) và các ngăn bị khách báo lỗi. Ngăn bị báo lỗi tự khoá, không cho thuê
   cho đến khi nhân viên bấm "Sửa xong, mở khoá".

Khách có thể báo lỗi ngăn tủ (không mở được, kẹt, bẩn) ngay ở màn hình mở tủ hoặc khi quét QR.

**Dữ liệu mẫu:** để bảng thống kê có số liệu, web tự sinh khoảng 3 tháng đơn thuê mẫu cho 4 trạm
(`src/data/seed-data.ts`, cố định theo ngày nên lần nào mở cũng giống nhau). Đơn khách thật đặt trong demo
được cộng thêm và có nhãn **MỚI**. Các giả định chi phí lấy từ tiểu luận, sửa ở `COSTS` trong `src/lib/analytics.ts`.
Dữ liệu mẫu được chỉnh để mỗi trạm lãi khoảng 30–70 triệu/tháng (tháng đầu thấp, tăng dần; Royal City và
Times City đông khách hơn). Mức cầu từng trạm ở `STATION_FACTOR`, số bản mỗi món ở `STOCK_COPIES` và số đơn
cơ bản mỗi ngày ở `BASE_ORDERS_PER_DAY`, đều trong `src/data/seed-data.ts`.

## Giao diện

- Màu chủ đạo: bảng màu xanh lục lam (Cyan), khai báo trong `src/app/globals.css`
  (ví dụ `#0e7490` = rgb(14, 116, 144) cho thanh tiêu đề, `#06b6d4` = rgb(6, 182, 212) cho điểm nhấn).
- Font: Be Vietnam Pro cho tiêu đề, Inter cho nội dung (đều hỗ trợ tiếng Việt).

## Ảnh sản phẩm

Ảnh món đồ lấy từ [Unsplash](https://unsplash.com/license) (dùng miễn phí, kể cả mục đích thương mại, không bắt buộc ghi nguồn).
Ảnh được tải thẳng từ máy chủ ảnh của Unsplash theo đúng cỡ cần hiển thị.
Mã ảnh và tên tác giả nằm ở trường `photo` của từng món trong `src/data/catalog.ts`; muốn đổi ảnh thì thay mã ảnh ở đó.

## Công nghệ

- Next.js (App Router) + TypeScript + Tailwind CSS, deploy trên **Vercel**
- PostgreSQL trên **Neon** (gói miễn phí), truy cập qua Drizzle ORM

## Chạy trên máy

```bash
npm install
npm run dev
```

Mở http://localhost:3000 (giao diện người dùng) và http://localhost:3000/admin (quản trị trạm).

Chưa có database thì app vẫn chạy bằng dữ liệu mẫu trong `src/data/catalog.ts`.

Ví, đơn thuê, gói hội viên của người dùng thử được lưu ngay trên trình duyệt của họ (`src/lib/stores/demo-store.ts`),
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
src/
├── app/                    các trang (App Router)
│   ├── (app)/              màn hình khách trong khung điện thoại: trang chủ, danh mục, món, combo,
│   │                       thanh toán, đơn thuê, ví, tài khoản, trạm, quét mã ngăn tủ
│   ├── admin/              trang quản trị (Tổng quan, Vận hành trạm, Bảo trì) và trang in mã QR
│   ├── chinh-sach/         bảng phí cọc, hỏng, mất đồ (công khai)
│   └── dang-nhap/          đăng nhập, đăng ký bằng tên + SĐT, OTP giả lập
├── components/
│   ├── ui/                 khung chung: thanh tiêu đề, thanh điều hướng, lớp phủ, ảnh món, biểu tượng
│   ├── station/            tìm trạm, bản đồ Leaflet, trang trạm
│   ├── rent/               thẻ món, chọn ngày thuê, thanh toán, hướng dẫn, gói bảo vệ, CCCD
│   ├── orders/             đơn thuê, mở tủ lấy và trả đồ, quét mã ngăn, báo lỗi ngăn
│   ├── account/            tài khoản, ví
│   ├── auth/               màn đăng nhập, chặn trang khi chưa đăng nhập
│   └── admin/              các tab, biểu đồ, xem ảnh và liên hệ khách của trang quản trị
├── data/                   dữ liệu và số liệu cấu hình, sửa ở đây khi muốn đổi con số
│   ├── catalog.ts          danh mục đồ, giá, combo, gói hội viên, 4 trạm tủ
│   ├── policy.ts           cọc, phí trễ, bảng phí hỏng, gói bảo vệ, quỹ dự phòng
│   ├── lockers.ts          cách xếp đồ vào 40 ngăn tủ
│   └── seed-data.ts        sinh 3 tháng đơn thuê mẫu cho trang quản trị
├── lib/                    xử lý nghiệp vụ
│   ├── stores/             dữ liệu lưu trên trình duyệt: tài khoản, đơn thuê và ví, vận hành trạm
│   ├── pricing.ts          tính tiền thuê, ưu đãi và tiền cọc
│   ├── analytics.ts        doanh thu, chi phí, lợi nhuận và các chỉ số (chi phí ở COSTS)
│   ├── station.ts          trạng thái ngăn tủ, khoảng cách đến trạm
│   └── image.ts            thu nhỏ ảnh chụp
└── db/                     schema database và kết nối (chưa bắt buộc)
public/qr/                  ảnh mã QR mở link demo
scripts/seed.ts             nạp dữ liệu mẫu vào database
```
