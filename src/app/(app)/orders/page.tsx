import { MiniAppHeader } from "@/components/ui/MiniAppHeader";
import { OrdersView } from "@/components/orders/OrdersView";

export default function OrdersPage() {
  return (
    <>
      <MiniAppHeader title="Đơn thuê" />
      <OrdersView />
    </>
  );
}
