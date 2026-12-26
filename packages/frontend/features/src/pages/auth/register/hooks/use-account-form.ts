"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import { buildAccountSchema, type AccountInputs } from "./account-schema";

export function useAccountForm({ email = "" } = {}) {
  const t = useTranslations("validation");

  return useForm<AccountInputs>({
    resolver: yupResolver(buildAccountSchema(t)),
    defaultValues: { name: "", email, password: "", avatar: null },
  });
}
