import { AuthGate } from "@/components/auth/AuthGate";
import { BottomNav } from "@/components/ui/BottomNav";
import { PolicySweeper } from "@/components/rent/PolicySweeper";

/**
 * Khung "điện thoại": trên điện thoại chiếm toàn màn hình,
 * trên máy tính hiển thị ở giữa với chiều rộng như một chiếc điện thoại.
 * Phải đăng nhập (tên + số điện thoại, OTP giả lập) mới vào được app.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-slate-50 shadow-xl md:my-6 md:min-h-[calc(100dvh-3rem)] md:overflow-hidden md:rounded-[2rem]">
      <AuthGate>
        <PolicySweeper />
        <div className="flex flex-1 flex-col">{children}</div>
        <BottomNav />
      </AuthGate>
    </div>
  );
}
