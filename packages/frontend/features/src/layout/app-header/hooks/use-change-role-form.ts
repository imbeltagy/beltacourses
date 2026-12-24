"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { User } from "../../../types/api/users";
import { toProfileInputs } from "../../../utils/profile-form";
import {
  buildChangeRoleSchema,
  type ChangeRoleInputs,
} from "./change-role-schema";

export function useChangeRoleForm(user: User) {
  const t = useTranslations("validation");

  return useForm<ChangeRoleInputs>({
    resolver: yupResolver(buildChangeRoleSchema(t)),
    defaultValues: { ...toProfileInputs(user), role: "" },
  });
}
