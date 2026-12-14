import { BottomNav } from "@/components/BottomNav";

/**
 * Khung "điện thoại": trên điện thoại chiếm toàn màn hình,
 * trên máy tính hiển thị ở giữa với chiều rộng như một chiếc điện thoại.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-[#fff7fa] shadow-xl md:my-6 md:min-h-[calc(100dvh-3rem)] md:overflow-hidden md:rounded-[2rem]">
      <div className="flex flex-1 flex-col">{children}</div>
      <BottomNav />
    </div>
  );
}
