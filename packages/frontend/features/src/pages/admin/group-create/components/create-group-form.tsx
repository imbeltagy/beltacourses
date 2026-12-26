"use client";

import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { GroupFields } from "../../../../components/group-form/group-fields";
import { useCreateGroupSubmit } from "../hooks/use-create-group-submit";

export function CreateGroupForm() {
  const t = useTranslations("admin.groups.form");
  const { form, onSubmit, isPending } = useCreateGroupSubmit();

  return (
    <Form
      onSubmit={onSubmit}
      methods={form}
      className="bg-card flex max-w-3xl flex-col gap-4 rounded-2xl border p-4 sm:p-6"
    >
      <GroupFields />
      <div className="flex justify-end">
        <Button type="submit" isPending={isPending}>
          {t("create")}
        </Button>
      </div>
    </Form>
  );
}
