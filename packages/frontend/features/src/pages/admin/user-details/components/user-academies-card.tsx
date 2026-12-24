"use client";

import { useTranslations } from "next-intl";
import { Card } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { IdentityItem } from "../../../../components/identity-item";
import type { UserAcademy } from "../../../../types/api/academies";

export function UserAcademiesCard({ academies }: { academies: UserAcademy[] }) {
  const t = useTranslations("admin.users.academies");
  const tRoles = useTranslations("academies.roles");

  return (
    <Card className="max-w-2xl">
      <Card.Header>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
      </Card.Header>
      <Card.Content>
        {academies.length === 0 ? (
          <p className="text-muted text-sm">{t("empty")}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {academies.map(({ id, name, logo, role }) => (
              <li key={id}>
                <Link
                  href={`/academies/${id}`}
                  className="hover:bg-default block rounded-md"
                >
                  <IdentityItem
                    className="border-0"
                    name={name}
                    imageUrl={logo?.url}
                    detail={tRoles(role)}
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card.Content>
    </Card>
  );
}
