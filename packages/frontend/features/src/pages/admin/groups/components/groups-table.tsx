import { useFormatter, useTranslations } from "next-intl";
import { StatusBadge, Table } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { TableEmpty } from "../../../../components/table-empty";
import { DATE_FORMAT } from "../../../../configs/formats";
import type { Group } from "../../../../types/api/groups";

/** Beyond this, the row shows a "+N" chip instead of growing unboundedly. */
const PERMISSION_CHIP_LIMIT = 4;

export function GroupsTable({ groups }: { groups: Group[] }) {
  const t = useTranslations("admin.groups");
  const format = useFormatter();

  if (groups.length === 0) {
    return <TableEmpty message={t("empty")} />;
  }

  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content aria-label={t("title")}>
          <Table.Header>
            <Table.Column id="name" isRowHeader>
              {t("columns.name")}
            </Table.Column>
            <Table.Column id="permissions">
              {t("columns.permissions")}
            </Table.Column>
            <Table.Column id="members" className="whitespace-nowrap">
              {t("columns.members")}
            </Table.Column>
            <Table.Column id="created">{t("columns.created")}</Table.Column>
          </Table.Header>
          <Table.Body>
            {groups.map((group) => {
              const shown = group.permissions.slice(0, PERMISSION_CHIP_LIMIT);
              const hidden = group.permissions.length - shown.length;

              return (
                <Table.Row key={group.id} id={group.id}>
                  <Table.Cell>
                    <div className="min-w-0">
                      <Link
                        href={`/groups/${group.id}`}
                        className="block truncate font-medium hover:text-accent hover:underline"
                      >
                        {group.name}
                      </Link>
                      {group.description && (
                        <div className="max-w-[32ch] truncate text-xs text-muted">
                          <bdi>{group.description}</bdi>
                        </div>
                      )}
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <div className="flex flex-wrap gap-1">
                      {shown.map((permission) => (
                        <StatusBadge
                          key={permission}
                          variant="secondary"
                          className="font-mono text-xs"
                        >
                          <span dir="ltr">{permission}</span>
                        </StatusBadge>
                      ))}
                      {hidden > 0 && (
                        <span
                          title={group.permissions
                            .slice(PERMISSION_CHIP_LIMIT)
                            .join(", ")}
                        >
                          <StatusBadge variant="outline">+{hidden}</StatusBadge>
                        </span>
                      )}
                    </div>
                  </Table.Cell>
                  <Table.Cell className="text-muted">
                    {group.users_count}
                  </Table.Cell>
                  <Table.Cell className="whitespace-nowrap text-muted">
                    {format.dateTime(new Date(group.created_at), DATE_FORMAT)}
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
