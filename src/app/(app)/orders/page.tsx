import { MiniAppHeader } from "@/components/MiniAppHeader";
import { OrdersView } from "@/components/OrdersView";

export default function OrdersPage() {
  return (
    <>
      <MiniAppHeader title="Đơn thuê" />
      <OrdersView />
    </>
  );
}
