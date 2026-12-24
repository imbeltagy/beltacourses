"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Building2, Receipt, UserCircle, UserPlus } from "lucide-react";
import { Dropdown, Label } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { guardLeave } from "@repo/frontend/utils/leave-guard";
import { AccountMenu } from "../../../components/account-menu";
import { MODERATOR_ROLES, type UserDetails } from "../../../types/api/users";
import { AcademiesMenuSection } from "./academies-menu-section";
import { ChangeRoleDialog } from "./change-role-dialog";

export function ClientAccountMenu({ user }: { user: UserDetails }) {
  const t = useTranslations("nav");
  const router = useRouter();
  const [isChangingRole, setIsChangingRole] = useState(false);
  const academies = user.academies ?? [];
  const canCreateAcademy =
    user.confirmed && !MODERATOR_ROLES.includes(user.role);

  return (
    <>
      <AccountMenu user={user}>
        {academies.length > 0 && <AcademiesMenuSection academies={academies} />}
        <Dropdown.Item
          id="profile"
          textValue={t("profile")}
          onAction={() => guardLeave(() => router.push("/profile"))}
        >
          <UserCircle aria-hidden="true" className="size-4" />
          <Label>{t("profile")}</Label>
        </Dropdown.Item>
        <Dropdown.Item
          id="purchases"
          textValue={t("purchases")}
          onAction={() => guardLeave(() => router.push("/purchases"))}
        >
          <Receipt aria-hidden="true" className="size-4" />
          <Label>{t("purchases")}</Label>
        </Dropdown.Item>
        {canCreateAcademy && (
          <Dropdown.Item
            id="create-academy"
            textValue={t("createAcademy")}
            onAction={() => guardLeave(() => router.push("/academies/new"))}
          >
            <Building2 aria-hidden="true" className="size-4" />
            <Label>{t("createAcademy")}</Label>
          </Dropdown.Item>
        )}
        {user.role === "academy_moderator" && (
          <Dropdown.Item
            id="change-role"
            textValue={t("createAccount")}
            onAction={() => setIsChangingRole(true)}
          >
            <UserPlus aria-hidden="true" className="size-4" />
            <Label>{t("createAccount")}</Label>
          </Dropdown.Item>
        )}
      </AccountMenu>

      {isChangingRole && (
        <ChangeRoleDialog
          user={user}
          onClose={() => setIsChangingRole(false)}
        />
      )}
    </>
  );
}
