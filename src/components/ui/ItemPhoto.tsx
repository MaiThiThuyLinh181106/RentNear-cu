import { itemPhotoUrl, type Item } from "@/data/catalog";

/**
 * Ảnh thật của món đồ (Unsplash). Ảnh được cắt sẵn đúng cỡ trên máy chủ của Unsplash
 * nên tải nhanh; khung bên ngoài quyết định kích thước hiển thị.
 */
export function ItemPhoto({
  item,
  size = 160,
  ratio = 1,
  className = "",
  eager = false,
}: {
  item: Item;
  /** Chiều rộng ảnh cần tải, tính theo px hiển thị (đã nhân đôi cho màn hình sắc nét). */
  size?: number;
  /** Tỉ lệ rộng / cao. */
  ratio?: number;
  className?: string;
  eager?: boolean;
}) {
  const w = Math.round(size * 2);
  const h = Math.round(w / ratio);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={itemPhotoUrl(item, w, h)}
      alt={item.name}
      width={w}
      height={h}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`bg-brand-50 object-cover ${className}`}
    />
  );
}
