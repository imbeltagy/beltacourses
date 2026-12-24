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

const PROFILE_FIELDS = [
  "name",
  "bio",
  "gender",
  "date_of_birth",
  "avatar",
] as const satisfies (keyof EditUserInputs)[];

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

  // The group goes first: it is the request that is more often refused, and then nothing is saved.
  const submit: SubmitHandler<EditUserInputs> = async (data) => {
    if (isChanged("group_id", data) && !(await saveGroup(data))) return;
    if (
      PROFILE_FIELDS.some((field) => isChanged(field, data)) &&
      !(await saveProfile(data))
    )
      return;

    onSaved();
  };

  function isChanged(field: keyof EditUserInputs, data: EditUserInputs) {
    return data[field] !== form.formState.defaultValues?.[field];
  }

  async function saveGroup({ group_id }: EditUserInputs): Promise<boolean> {
    // A retry after the profile failed: the group is already saved.
    if (group_id === user.group?.id) return true;

    const result = await assignGroup({ groupId: group_id, userId: user.id });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "assignGroup"),
      });
      return false;
    }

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
