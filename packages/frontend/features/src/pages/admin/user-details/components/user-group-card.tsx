"use client";

import { useTranslations } from "next-intl";
import { Card, Select, toast } from "@repo/frontend/ui";
import { useAssignUserToGroup } from "../../../../api/hooks/groups/assign-user-to-group-hook";
import type { Group } from "../../../../types/api/groups";
import type { User } from "../../../../types/api/users";
import { localizeError } from "../../../../utils/localize-error";

export function UserGroupCard({
  user,
  groups,
}: {
  user: User;
  groups: Group[];
}) {
  const t = useTranslations("admin.users.group");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: assign, isPending: pending } = useAssignUserToGroup();

  const change = async (next: string) => {
    if (next === user.group?.id) return;

    const result = await assign({ groupId: next, userId: user.id });

    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "assignGroup"));
      return;
    }

    toast.success(tActions("groupAssignmentUpdated"));
  };

  return (
    <Card className="max-w-2xl">
      <Card.Header>
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="text-sm text-muted">{t("hint")}</p>
      </Card.Header>
      <Card.Content>
        <Select
          aria-label={t("title")}
          placeholder={t("none")}
          options={groups}
          identifier={(group) => group.id}
          value={groups.find((group) => group.id === user.group?.id) ?? null}
          onSelect={(group) => void change(group.id)}
          renderListItem={(group) => group.name}
          renderLabel={(group) => group.name}
          isDisabled={pending}
        />
      </Card.Content>
    </Card>
  );
}
