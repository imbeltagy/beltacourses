"use client";

import { useForm, type SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import * as yup from "yup";
import { toast } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { useCreateGroup } from "../../api/hooks/groups/create-group-hook";
import { useUpdateGroup } from "../../api/hooks/groups/update-group-hook";
import type { Group } from "../../types/api/groups";
import { localizeError } from "../../utils/localize-error";

type T = ReturnType<typeof useTranslations<"validation">>;

const buildSchema = (t: T) =>
  yup.object().shape({
    name: yup
      .string()
      .min(2, t("nameMin", { min: 2 }))
      .max(100, t("nameMax", { max: 100 }))
      .required(t("nameRequired")),
    description: yup
      .string()
      .max(1000, t("descriptionMax", { max: 1000 }))
      .default(""),
    permissions: yup
      .array(yup.string().required())
      .min(1, t("permissionsRequired"))
      .required(t("permissionsRequired")),
  });

export type GroupFormInputs = yup.InferType<ReturnType<typeof buildSchema>>;

export function useGroupForm(group?: Group) {
  const router = useRouter();
  const { mutateAsync: createGroup } = useCreateGroup();
  const { mutateAsync: updateGroup } = useUpdateGroup();
  const tValidation = useTranslations("validation");
  const tErrors = useTranslations("errors");
  const tActions = useTranslations("actions");

  const form = useForm<GroupFormInputs>({
    resolver: yupResolver(buildSchema(tValidation)),
    defaultValues: {
      name: group?.name ?? "",
      description: group?.description ?? "",
      permissions: group?.permissions ?? [],
    },
  });

  const submit: SubmitHandler<GroupFormInputs> = async (data) => {
    if (group) {
      const result = await updateGroup({
        id: group.id,
        input: {
          name: data.name,
          description: data.description || null,
          permissions: data.permissions,
        },
      });

      if (!result.success) {
        form.setError("root", {
          message: localizeError(tErrors, result.error, "updateGroup"),
        });
        return;
      }

      toast.success(tActions("groupUpdated"));
      return;
    }

    const result = await createGroup({
      name: data.name,
      description: data.description || null,
      permissions: data.permissions,
    });

    if (!result.success) {
      form.setError("root", {
        message: localizeError(tErrors, result.error, "createGroup"),
      });
      return;
    }

    toast.success(tActions("groupCreated"));
    router.replace(`/groups/${result.data.id}`);
  };

  return { form, isEdit: !!group, onSubmit: form.handleSubmit(submit) };
}
