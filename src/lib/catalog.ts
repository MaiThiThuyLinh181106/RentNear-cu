// Dữ liệu mẫu của trạm demo. Đây cũng là nguồn để seed database (scripts/seed.ts).

export type CategorySlug = "nha-cua" | "da-ngoai" | "su-kien" | "giai-tri" | "am-thuc";

export type Category = {
  slug: CategorySlug;
  name: string;
  emoji: string;
  description: string;
};

export type Tier = "pho-thong" | "cao-cap";
export type LockerSize = "S" | "M" | "L";

export type Item = {
  id: string;
  name: string;
  category: CategorySlug;
  emoji: string;
  pricePerDay: number; // VNĐ
  deposit: number; // VNĐ, tạm giữ và hoàn khi trả
  retailPrice: number; // VNĐ, giá mua mới để so sánh "Thuê vs Mua"
  tier: Tier;
  lockerSize: LockerSize;
  stock: number;
  description: string;
  popular?: boolean;
};

export type Station = {
  id: string;
  name: string; // tên khu chung cư
  address: string;
  spot: string; // vị trí đặt tủ trong khu
  lat: number;
  lng: number;
  households: number;
  lockerCount: number;
};

/**
 * 4 trạm tủ của bản thử nghiệm ban đầu tại Hà Nội.
 * Toạ độ là vị trí gần đúng của từng khu, đủ để tính khoảng cách và hiện trên bản đồ.
 */
export const stations: Station[] = [
  {
    id: "b1-b6",
    name: "B1–B6 Nguyễn Cơ Thạch",
    address: "Đường Nguyễn Cơ Thạch, Mỹ Đình, Nam Từ Liêm",
    spot: "Khu tiện ích chung, sảnh tòa B3",
    lat: 21.0338,
    lng: 105.7661,
    households: 3000,
    lockerCount: 40,
  },
  {
    id: "royal-city",
    name: "Royal City",
    address: "72A Nguyễn Trãi, Thượng Đình, Thanh Xuân",
    spot: "Tầng hầm B1, cạnh sảnh thang máy tòa R4",
    lat: 21.00277,
    lng: 105.81536,
    households: 4500,
    lockerCount: 40,
  },
  {
    id: "times-city",
    name: "Times City",
    address: "458 Minh Khai, Vĩnh Tuy, Hai Bà Trưng",
    spot: "Sảnh tòa T5, cạnh quầy lễ tân",
    lat: 20.9958,
    lng: 105.868,
    households: 6000,
    lockerCount: 40,
  },
  {
    id: "goldmark-city",
    name: "Goldmark City",
    address: "136 Hồ Tùng Mậu, Phú Diễn, Bắc Từ Liêm",
    spot: "Sảnh tòa Ruby 1, gần lối vào siêu thị",
    lat: 21.0419,
    lng: 105.7734,
    households: 4000,
    lockerCount: 40, // 10 ngăn S, 20 ngăn M, 10 ngăn L
  },
];

export function getStation(id: string | null | undefined) {
  return stations.find((s) => s.id === id) ?? stations[0];
}

export const MEMBERSHIP = {
  price: 99_000,
  freeRentals: 4,
  premiumDiscount: 0.2,
};

export const categories: Category[] = [
  { slug: "nha-cua", name: "Chăm sóc nhà cửa", emoji: "🧹", description: "Máy hút bụi, máy giặt thảm, máy khoan, thang gấp" },
  { slug: "da-ngoai", name: "Du lịch & Dã ngoại", emoji: "⛺", description: "Lều, bàn ghế gấp, vali, túi ngủ" },
  { slug: "su-kien", name: "Sự kiện", emoji: "🎉", description: "Loa kéo, đèn trang trí, máy tạo bong bóng" },
  { slug: "giai-tri", name: "Giải trí tại gia", emoji: "🎬", description: "Máy chiếu, máy chơi game, board game, máy ảnh" },
  { slug: "am-thuc", name: "Ẩm thực tại gia", emoji: "🍲", description: "Nồi lẩu, bếp nướng không khói, máy làm kem" },
];

export const items: Item[] = [
  // Chăm sóc nhà cửa
  { id: "may-hut-bui", name: "Máy hút bụi công suất lớn", category: "nha-cua", emoji: "🧹", pricePerDay: 30_000, deposit: 300_000, retailPrice: 2_500_000, tier: "pho-thong", lockerSize: "L", stock: 2, description: "Lực hút mạnh, kèm đầu hút khe và đầu hút đệm. Đã vệ sinh, thay túi lọc sau mỗi lượt." },
  { id: "may-giat-tham", name: "Máy giặt thảm / sofa", category: "nha-cua", emoji: "🛋️", pricePerDay: 60_000, deposit: 500_000, retailPrice: 6_000_000, tier: "cao-cap", lockerSize: "L", stock: 1, description: "Phun – hút giặt thảm, sofa, nệm. Kèm 1 chai dung dịch giặt mini." },
  { id: "may-khoan", name: "Máy khoan cầm tay", category: "nha-cua", emoji: "🔩", pricePerDay: 25_000, deposit: 200_000, retailPrice: 1_200_000, tier: "pho-thong", lockerSize: "M", stock: 2, description: "Máy khoan pin kèm bộ mũi khoan tường, gỗ, sắt." },
  { id: "thang-gap", name: "Thang gấp nhôm 5 bậc", category: "nha-cua", emoji: "🪜", pricePerDay: 20_000, deposit: 200_000, retailPrice: 1_500_000, tier: "pho-thong", lockerSize: "L", stock: 1, description: "Thang nhôm gấp gọn, chịu tải 150kg." },

  // Du lịch & Dã ngoại
  { id: "leu-4-nguoi", name: "Lều cắm trại 4 người", category: "da-ngoai", emoji: "⛺", pricePerDay: 50_000, deposit: 300_000, retailPrice: 1_800_000, tier: "pho-thong", lockerSize: "M", stock: 3, description: "Lều 2 lớp chống mưa, dựng trong 5 phút. Đã giặt sấy sau mỗi lượt.", popular: true },
  { id: "ban-ghe-gap", name: "Bộ bàn + 4 ghế gấp", category: "da-ngoai", emoji: "🪑", pricePerDay: 40_000, deposit: 300_000, retailPrice: 1_500_000, tier: "pho-thong", lockerSize: "L", stock: 2, description: "Khung nhôm nhẹ, có túi đựng." },
  { id: "vali", name: "Vali kéo 24 inch", category: "da-ngoai", emoji: "🧳", pricePerDay: 30_000, deposit: 300_000, retailPrice: 1_200_000, tier: "pho-thong", lockerSize: "L", stock: 2, description: "Vali nhựa PC, khóa số TSA." },
  { id: "tui-ngu", name: "Túi ngủ", category: "da-ngoai", emoji: "🛌", pricePerDay: 20_000, deposit: 150_000, retailPrice: 600_000, tier: "pho-thong", lockerSize: "M", stock: 4, description: "Túi ngủ dùng ở 10–20°C, đã giặt sạch." },

  // Sự kiện
  { id: "loa-keo", name: "Loa kéo + 2 micro", category: "su-kien", emoji: "🔊", pricePerDay: 70_000, deposit: 500_000, retailPrice: 3_500_000, tier: "cao-cap", lockerSize: "L", stock: 2, description: "Loa kéo bluetooth, pin 6 giờ, kèm 2 micro không dây.", popular: true },
  { id: "den-trang-tri", name: "Bộ đèn trang trí tiệc", category: "su-kien", emoji: "✨", pricePerDay: 20_000, deposit: 100_000, retailPrice: 400_000, tier: "pho-thong", lockerSize: "S", stock: 3, description: "Dây đèn LED 10m và bóng đèn đổi màu." },
  { id: "may-bong-bong", name: "Máy tạo bong bóng", category: "su-kien", emoji: "🫧", pricePerDay: 30_000, deposit: 150_000, retailPrice: 700_000, tier: "pho-thong", lockerSize: "M", stock: 1, description: "Kèm 1 lít dung dịch, phù hợp sinh nhật trẻ em." },

  // Giải trí tại gia
  { id: "may-chieu", name: "Máy chiếu mini Full HD", category: "giai-tri", emoji: "📽️", pricePerDay: 80_000, deposit: 1_000_000, retailPrice: 5_000_000, tier: "cao-cap", lockerSize: "M", stock: 2, description: "Máy chiếu Full HD, kèm màn chiếu treo 80 inch và cáp HDMI.", popular: true },
  { id: "may-choi-game", name: "Máy chơi game + 2 tay cầm", category: "giai-tri", emoji: "🎮", pricePerDay: 100_000, deposit: 1_500_000, retailPrice: 12_000_000, tier: "cao-cap", lockerSize: "M", stock: 1, description: "Máy chơi game console, cài sẵn game nhiều người chơi." },
  { id: "board-game", name: "Board game nhóm", category: "giai-tri", emoji: "🎲", pricePerDay: 20_000, deposit: 100_000, retailPrice: 500_000, tier: "pho-thong", lockerSize: "S", stock: 4, description: "Ma sói, Uno, Cờ tỷ phú… chọn 1 hộp khi nhận." },
  { id: "may-anh", name: "Máy ảnh mirrorless", category: "giai-tri", emoji: "📷", pricePerDay: 150_000, deposit: 2_000_000, retailPrice: 15_000_000, tier: "cao-cap", lockerSize: "S", stock: 1, description: "Kèm ống kit, 1 pin dự phòng và thẻ nhớ 64GB." },

  // Ẩm thực tại gia
  { id: "noi-lau", name: "Nồi lẩu điện 2 ngăn", category: "am-thuc", emoji: "🍲", pricePerDay: 40_000, deposit: 200_000, retailPrice: 800_000, tier: "pho-thong", lockerSize: "M", stock: 3, description: "Nồi lẩu uyên ương 5 lít, 6–8 người ăn. Đã rửa và khử khuẩn.", popular: true },
  { id: "bep-nuong", name: "Bếp nướng điện không khói", category: "am-thuc", emoji: "🥩", pricePerDay: 45_000, deposit: 300_000, retailPrice: 1_200_000, tier: "pho-thong", lockerSize: "M", stock: 2, description: "Mặt nướng chống dính, khay hứng mỡ tháo rời." },
  { id: "may-lam-kem", name: "Máy làm kem / bánh", category: "am-thuc", emoji: "🍦", pricePerDay: 35_000, deposit: 200_000, retailPrice: 1_000_000, tier: "pho-thong", lockerSize: "M", stock: 1, description: "Làm kem trong 30 phút. Kèm công thức." },
];

export const combos = [
  { id: "lau-chieu", name: "Combo Lẩu + Máy chiếu", itemIds: ["noi-lau", "may-chieu"], discount: 0.15, tagline: "Tối thứ Sáu ăn lẩu, xem phim" },
  { id: "cam-trai", name: "Combo Cắm trại cuối tuần", itemIds: ["leu-4-nguoi", "ban-ghe-gap", "tui-ngu"], discount: 0.15, tagline: "Đi chơi không cần mua đồ" },
];

export function getItem(id: string) {
  return items.find((i) => i.id === id);
}

export function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}

export function itemsByCategory(slug: CategorySlug) {
  return items.filter((i) => i.category === slug);
}

export function formatVND(amount: number) {
  return amount.toLocaleString("vi-VN") + "đ";
}

/** Số lần thuê để bằng tiền mua mới. */
export function rentalsToBreakEven(item: Item) {
  return Math.ceil(item.retailPrice / item.pricePerDay);
}
