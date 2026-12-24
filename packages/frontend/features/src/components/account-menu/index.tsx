"use client";

import { useTranslations } from "next-intl";
import { LogOut, Shield, UserCircle } from "lucide-react";
import { Avatar, Dropdown, Label, Separator } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useLogout } from "../../api/hooks/auth/logout-hook";
import type { User } from "../../types/api/users";

export function AccountMenu({ user }: { user: User | null }) {
  const t = useTranslations("nav");
  const router = useRouter();
  const { mutate: signOut, isPending: pending } = useLogout();
  // Logout reloads the page; the guard then redirects to /login.

  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={t("accountMenu")}
        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full outline-none hover:bg-default focus-visible:ring-[3px] focus-visible:ring-focus/50"
      >
        {user?.avatar ? (
          <Avatar className="size-8">
            <Avatar.Image src={user.avatar.url} alt="" />
            <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
          </Avatar>
        ) : (
          <UserCircle className="size-7" aria-hidden="true" />
        )}
      </Dropdown.Trigger>

      <Dropdown.Popover placement="bottom end" className="w-59">
        <div className="px-3 py-2">
          <div className="truncate text-sm font-medium">
            {user?.name ?? t("signedIn")}
          </div>
          <div className="text-muted truncate text-xs">{user?.email ?? ""}</div>
        </div>

        <Separator />

        <Dropdown.Menu
          onAction={(key) => {
            if (key === "change-password") router.push("/reset-password");
            if (key === "logout") signOut();
          }}
        >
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
            <LogOut aria-hidden="true" className="size-4" />
            <Label>{pending ? t("signingOut") : t("logOut")}</Label>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
