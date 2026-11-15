import { useFormatter, useTranslations } from "next-intl";
import { Avatar, StatusBadge, Table } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { DATE_FORMAT } from "../../../../configs/formats";
import type { User } from "../../../../types/api/users";

export function UsersTable({ users }: { users: User[] }) {
  const t = useTranslations("admin.users");
  const tRoles = useTranslations("roles");
  const format = useFormatter();

  if (users.length === 0) {
    return (
      <div className="rounded-md border p-10 text-center text-sm text-muted">
        {t("empty")}
      </div>
    );
  }

  return (
    // The table, not the page, owns the horizontal overflow — the shell clips
    // page-level overflow-x, so a wide table would otherwise be unreachable.
    <Table>
      <Table.ScrollContainer>
        <Table.Content aria-label={t("title")}>
          <Table.Header>
            <Table.Column id="name" isRowHeader>
              {t("columns.name")}
            </Table.Column>
            <Table.Column id="role">{t("columns.role")}</Table.Column>
            <Table.Column id="group">{t("columns.group")}</Table.Column>
            <Table.Column id="status">{t("columns.status")}</Table.Column>
            <Table.Column id="joined">{t("columns.joined")}</Table.Column>
          </Table.Header>
          <Table.Body>
            {users.map((user) => (
              <Table.Row key={user.id} id={user.id}>
                <Table.Cell>
                <div className="flex items-center gap-3">
                  <Avatar className="size-8">
                    {user.avatar && (
                      <Avatar.Image src={user.avatar.url} alt="" />
                    )}
                    <Avatar.Fallback className="text-xs">
                      {initials(user.name)}
                    </Avatar.Fallback>
                  </Avatar>
                  <div className="min-w-0">
                    <Link
                      href={`/users/${user.id}`}
                      className="block truncate font-medium hover:text-accent hover:underline"
                    >
                      {user.name}
                    </Link>
                    <div className="truncate text-xs text-muted">
                      {user.email}
                    </div>
                  </div>
                </div>
                </Table.Cell>
                <Table.Cell>
                  <StatusBadge variant="secondary">
                    {tRoles(user.role)}
                  </StatusBadge>
                </Table.Cell>
                <Table.Cell className="text-muted">
                  {user.group?.name ?? "—"}
                </Table.Cell>
                <Table.Cell>
                  <StatusBadge variant={user.confirmed ? "default" : "outline"}>
                    {user.confirmed ? t("confirmed") : t("pending")}
                  </StatusBadge>
                </Table.Cell>
                <Table.Cell className="whitespace-nowrap text-muted">
                  {format.dateTime(new Date(user.created_at), DATE_FORMAT)}
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
