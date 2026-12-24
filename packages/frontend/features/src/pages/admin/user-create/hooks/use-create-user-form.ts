"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import { toProfileInputs } from "../../../../utils/profile-form";
import {
  buildCreateUserSchema,
  type CreateUserInputs,
} from "./create-user-schema";

export function useCreateUserForm() {
  const t = useTranslations("validation");

  return useForm<CreateUserInputs>({
    resolver: yupResolver(buildCreateUserSchema(t)),
    defaultValues: { ...toProfileInputs(), email: "", role: "student" },
  });
}
