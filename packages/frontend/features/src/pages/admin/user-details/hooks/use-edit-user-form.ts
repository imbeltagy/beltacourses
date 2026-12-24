"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { User } from "../../../../types/api/users";
import { toProfileInputs } from "../../../../utils/profile-form";
import { buildEditUserSchema, type EditUserInputs } from "./edit-user-schema";

export function useEditUserForm(user: User) {
  const t = useTranslations("validation");

  return useForm<EditUserInputs>({
    resolver: yupResolver(buildEditUserSchema(t)),
    defaultValues: {
      ...toProfileInputs(user),
      group_id: user.group?.id ?? "",
    },
  });
}
