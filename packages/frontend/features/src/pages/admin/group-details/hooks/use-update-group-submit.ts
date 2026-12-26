"use client";

import { useFormState, type SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useUpdateGroup } from "../../../../api/hooks/groups/update-group-hook";
import type { GroupFormInputs } from "../../../../components/group-form/group-form-schema";
import { useGroupForm } from "../../../../components/group-form/use-group-form";
import type { Group } from "../../../../types/api/groups";
import { localizeError } from "../../../../utils/localize-error";

export function useUpdateGroupSubmit({
  group,
  onSaved,
}: {
  group: Group;
  onSaved: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: updateGroup } = useUpdateGroup();
  const form = useGroupForm(group);
  const { isSubmitting, isDirty } = useFormState({ control: form.control });

  const submit: SubmitHandler<GroupFormInputs> = async (data) => {
    const result = await updateGroup({
      id: group.id,
      input: { ...data, description: data.description || null },
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "updateGroup"),
      });
      return;
    }

    toast.success(tActions("groupUpdated"));
    onSaved();
  };

  return {
    form,
    onSubmit: form.handleSubmit(submit),
    isPending: isSubmitting,
    isSubmitDisabled: !isDirty,
  };
}
