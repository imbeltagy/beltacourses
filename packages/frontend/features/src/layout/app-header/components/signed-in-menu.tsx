"use client";

import { useGetCurrentUser } from "../../../api/hooks/users/get-current-user-hook";
import { AccountMenu } from "../../../components/account-menu";
import { ClientAccountMenu } from "./client-account-menu";

export function SignedInMenu() {
  const { data: user } = useGetCurrentUser();

  return user ? <ClientAccountMenu user={user} /> : <AccountMenu user={null} />;
}
