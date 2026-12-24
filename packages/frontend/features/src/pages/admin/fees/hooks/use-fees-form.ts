"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { PlatformFees } from "../../../../types/api/fees";
import { buildFeesSchema, type FeesInputs } from "./fees-schema";

export function useFeesForm({ teacher, academy }: PlatformFees) {
  const t = useTranslations("validation");

  return useForm<FeesInputs>({
    resolver: yupResolver(buildFeesSchema(t)),
    defaultValues: { teacher: String(teacher), academy: String(academy) },
  });
}
