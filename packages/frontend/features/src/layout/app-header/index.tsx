"use client";

import { LocaleSwitcher } from "@repo/frontend/components/locale-switcher";
import { useGetCurrentUser } from "../../api/hooks/users/get-current-user-hook";
import { AccountMenu } from "../../components/account-menu";
import { ClientAccountMenu } from "./components/client-account-menu";

export function AppHeader() {
  const { data: user } = useGetCurrentUser();

  return (
    <header className="flex h-16 items-center justify-end gap-2 px-6">
      <LocaleSwitcher />
      {user ? <ClientAccountMenu user={user} /> : <AccountMenu user={null} />}
    </header>
  );
}
