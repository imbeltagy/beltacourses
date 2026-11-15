"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Card, Select, toast } from "@repo/frontend/ui";
import { assignUserToGroupAction } from "../../../../api/actions/groups/assign-user-to-group-action";
import type { Group } from "../../../../types/api/groups";
import type { User } from "../../../../types/api/users";
import { localizeError } from "../../../../utils/localize-error";

export function UserGroupCard({
  user,
  groups,
  onSaved,
}: {
  user: User;
  groups: Group[];
  onSaved: () => void;
}) {
  const t = useTranslations("admin.users.group");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const [pending, setPending] = useState(false);

  const change = async (next: string) => {
    if (next === user.group?.id) return;

    setPending(true);

    const result = await assignUserToGroupAction(next, user.id);

    setPending(false);

    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "assignGroup"));
      return;
    }

    toast.success(tActions("groupAssignmentUpdated"));
    onSaved();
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
