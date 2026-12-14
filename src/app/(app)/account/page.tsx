import { ComingSoon } from "@/components/ComingSoon";
import { formatVND, MEMBERSHIP } from "@/lib/catalog";

export default function AccountPage() {
  return (
    <ComingSoon
      title="Tài khoản"
      emoji="👤"
      text={`Gói Hội viên ${formatVND(MEMBERSHIP.price)}/tháng: ${MEMBERSHIP.freeRentals} lượt thuê đồ phổ thông + giảm ${MEMBERSHIP.premiumDiscount * 100}% đồ cao cấp.`}
    />
  );
}
