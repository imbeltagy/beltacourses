"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import { buildRejectSchema, type RejectInputs } from "./reject-schema";

export function useRejectForm() {
  const t = useTranslations("validation");

  return useForm<RejectInputs>({
    resolver: yupResolver(buildRejectSchema(t)),
    defaultValues: { reason: "" },
  });
}
