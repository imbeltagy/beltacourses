"use client";

import type { SubmitHandler } from "react-hook-form";
import { useTranslations } from "next-intl";
import { toast } from "@repo/frontend/ui";
import { useAssignUserToGroup } from "../../../../api/hooks/groups/assign-user-to-group-hook";
import { useUpdateUser } from "../../../../api/hooks/users/update-user-hook";
import type { User } from "../../../../types/api/users";
import { localizeError } from "../../../../utils/localize-error";
import { toProfileUpdate } from "../../../../utils/profile-form";
import type { EditUserInputs } from "./edit-user-schema";
import { useEditUserForm } from "./use-edit-user-form";

export function useUpdateUserSubmit({
  user,
  onSaved,
}: {
  user: User;
  onSaved: () => void;
}) {
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");
  const { mutateAsync: assignGroup } = useAssignUserToGroup();
  const { mutateAsync: updateUser } = useUpdateUser();
  const form = useEditUserForm(user);

  const submit: SubmitHandler<EditUserInputs> = async (data) => {
    const { group_id, ...profile } = data;

    if (hasChanges({ group_id }) && !(await saveGroup(group_id))) return;
    if (hasChanges(profile) && !(await saveProfile(data))) return;

    onSaved();
  };

  function hasChanges(fields: Partial<EditUserInputs>): boolean {
    const saved = form.formState.defaultValues;

    return Object.entries(fields).some(
      ([field, value]) => value !== saved?.[field as keyof EditUserInputs],
    );
  }

  async function saveGroup(groupId: string): Promise<boolean> {
    const result = await assignGroup({ groupId, userId: user.id });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "assignGroup"),
      });
      return false;
    }

    // Saving the profile can still fail, and a retry must compare with the new group.
    form.resetField("group_id", { defaultValue: groupId });
    toast.success(tActions("groupAssignmentUpdated"));
    return true;
  }

  async function saveProfile(data: EditUserInputs): Promise<boolean> {
    const result = await updateUser({
      id: user.id,
      input: toProfileUpdate(data),
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "updateUser"),
      });
      return false;
    }

    toast.success(tActions("userUpdated"));
    return true;
  }

  return { form, onSubmit: form.handleSubmit(submit) };
}
