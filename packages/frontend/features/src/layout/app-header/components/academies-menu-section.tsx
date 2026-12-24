"use client";

import { useTranslations } from "next-intl";
import { Avatar, Dropdown, Header, Separator } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { guardLeave } from "@repo/frontend/utils/leave-guard";
import type { UserAcademy } from "../../../types/api/academies";
import { initials } from "../../../utils/initials";

export function AcademiesMenuSection({
  academies,
}: {
  academies: UserAcademy[];
}) {
  const t = useTranslations("nav");
  const tRoles = useTranslations("academies.roles");
  const router = useRouter();

  return (
    <>
      <Dropdown.Section className="block max-h-60 scroll-pt-7 overflow-y-auto">
        <Header className="bg-overlay sticky top-0 z-10">
          {t("yourAcademies")}
        </Header>
        {academies.map(({ id, name, logo, role }) => (
          <Dropdown.Item
            key={id}
            id={`academy-${id}`}
            textValue={name}
            onAction={() => guardLeave(() => router.push(`/academies/${id}`))}
          >
            <Avatar className="size-8 shrink-0">
              {logo && <Avatar.Image src={logo.url} alt="" />}
              <Avatar.Fallback className="text-xs">
                {initials(name)}
              </Avatar.Fallback>
            </Avatar>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{name}</span>
              <span className="text-muted block text-xs">{tRoles(role)}</span>
            </span>
          </Dropdown.Item>
        ))}
      </Dropdown.Section>
      <Separator />
    </>
  );
}
