"use client";

import { useTranslations } from "next-intl";
import { LogOut, Shield, UserCircle } from "lucide-react";
import {
  Avatar,
  Dropdown,
  Label,
  Separator,
  StatusBadge,
} from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { guardLeave } from "@repo/frontend/utils/leave-guard";
import { useLogout } from "../../api/hooks/auth/logout-hook";
import type { User } from "../../types/api/users";
import { initials } from "../../utils/initials";

export function AccountMenu({
  user,
  children,
}: {
  user: User | null;
  /** The app's own menu items, shown above the shared ones. */
  children?: React.ReactNode;
}) {
  const t = useTranslations("nav");
  const tRoles = useTranslations("roles");
  const router = useRouter();
  const { mutate: signOut, isPending: pending } = useLogout();
  // Logout reloads the page; a page that needs a login then redirects to /login.

  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={t("accountMenu")}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-default focus-visible:ring-[3px] focus-visible:ring-focus/50"
      >
        {user ? (
          <AccountAvatar user={user} className="size-8" />
        ) : (
          <UserCircle className="size-7" aria-hidden="true" />
        )}
      </Dropdown.Trigger>

      <Dropdown.Popover placement="bottom end" className="w-75">
        <div className="flex items-center gap-3 px-3 py-2">
          {user && <AccountAvatar user={user} className="size-10" />}
          <div className="min-w-0">
            <div className="truncate text-sm font-medium">
              {user?.name ?? t("signedIn")}
            </div>
            <div className="text-muted truncate text-xs">
              {user?.email ?? ""}
            </div>
            {user && (
              <StatusBadge variant="secondary" className="mt-1">
                {tRoles(user.role)}
              </StatusBadge>
            )}
          </div>
        </div>

        <Separator />

        <Dropdown.Menu
          onAction={(key) => {
            if (key === "change-password") {
              guardLeave(() => router.push("/reset-password"));
            }
            if (key === "logout") guardLeave(() => signOut());
          }}
        >
          {children}
          <Dropdown.Item id="change-password" textValue={t("changePassword")}>
            <Shield aria-hidden="true" className="size-4" />
            <Label>{t("changePassword")}</Label>
          </Dropdown.Item>
          <Dropdown.Item
            id="logout"
            // Stay open so the "signing out" label is visible until the reload.
            shouldCloseOnSelect={false}
            textValue={t("logOut")}
            variant="danger"
            isDisabled={pending}
          >
            <LogOut aria-hidden="true" className="size-4 text-danger" />
            <Label>{pending ? t("signingOut") : t("logOut")}</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

function AccountAvatar({ user, className }: { user: User; className: string }) {
  return (
    <Avatar className={className}>
      {user.avatar && <Avatar.Image src={user.avatar.url} alt="" />}
      <Avatar.Fallback className="text-xs">
        {initials(user.name)}
      </Avatar.Fallback>
    </Avatar>
  );
}
