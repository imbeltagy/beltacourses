"use client";

import { useTranslations } from "next-intl";
import { Building2 } from "lucide-react";
import { Dropdown, Label } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { AccountMenu } from "../../../components/account-menu";
import { MODERATOR_ROLES, type UserDetails } from "../../../types/api/users";
import { AcademiesMenuSection } from "./academies-menu-section";

export function ClientAccountMenu({ user }: { user: UserDetails }) {
  const t = useTranslations("nav");
  const router = useRouter();
  const academies = user.academies ?? [];
  const canCreateAcademy =
    user.confirmed && !MODERATOR_ROLES.includes(user.role);

  return (
    <AccountMenu user={user}>
      {academies.length > 0 && <AcademiesMenuSection academies={academies} />}
      {canCreateAcademy && (
        <Dropdown.Item
          id="create-academy"
          textValue={t("createAcademy")}
          onAction={() => router.push("/academies/new")}
        >
          <Building2 aria-hidden="true" className="size-4" />
          <Label>{t("createAcademy")}</Label>
        </Dropdown.Item>
      )}
    </AccountMenu>
  );
}
