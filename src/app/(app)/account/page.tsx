import { AccountView } from "@/components/account/AccountView";
import { MiniAppHeader } from "@/components/ui/MiniAppHeader";

export default function AccountPage() {
  return (
    <>
      <MiniAppHeader title="Tài khoản" />
      <AccountView />
    </>
  );
}
