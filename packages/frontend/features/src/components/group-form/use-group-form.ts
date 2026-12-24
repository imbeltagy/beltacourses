"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { Group } from "../../types/api/groups";
import {
  buildGroupFormSchema,
  type GroupFormInputs,
} from "./group-form-schema";

export function useGroupForm(group?: Group) {
  const t = useTranslations("validation");

  return useForm<GroupFormInputs>({
    resolver: yupResolver(buildGroupFormSchema(t)),
    defaultValues: {
      name: group?.name ?? "",
      description: group?.description ?? "",
      permissions: group?.permissions ?? [],
    },
  });
}
