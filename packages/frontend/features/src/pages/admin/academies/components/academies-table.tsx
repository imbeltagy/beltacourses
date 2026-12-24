"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Table } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { UserAvatar } from "../../../../components/user-avatar";
import { DATE_FORMAT } from "../../../../configs/formats";
import type { Academy } from "../../../../types/api/academies";

export function AcademiesTable({ academies }: { academies: Academy[] }) {
  const t = useTranslations("admin.academies");
  const format = useFormatter();

  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content aria-label={t("title")}>
          <Table.Header>
            <Table.Column id="name" isRowHeader>
              {t("columns.name")}
            </Table.Column>
            <Table.Column id="description">
              {t("columns.description")}
            </Table.Column>
            <Table.Column id="created">{t("columns.created")}</Table.Column>
          </Table.Header>
          <Table.Body>
            {academies.map((academy) => (
              <Table.Row key={academy.id} id={academy.id}>
                <Table.Cell>
                  <div className="flex items-center gap-3">
                    {/* Above the link, which covers the row. */}
                    <div className="relative z-10 flex">
                      <UserAvatar
                        user={{ name: academy.name, avatar: academy.logo }}
                        className="size-8"
                      />
                    </div>
                    <Link
                      href={`/academies/${academy.id}`}
                      className="hover:text-accent max-w-[32ch] truncate font-medium after:absolute after:inset-0 hover:underline"
                    >
                      {academy.name}
                    </Link>
                  </div>
                </Table.Cell>
                <Table.Cell className="text-muted">
                  <div className="max-w-[60ch] truncate">
                    {academy.description ?? "—"}
                  </div>
                </Table.Cell>
                <Table.Cell className="text-muted whitespace-nowrap">
                  {format.dateTime(new Date(academy.created_at), DATE_FORMAT)}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
