"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import { buildRefundSchema, type RefundInputs } from "./refund-schema";

export function useRefundForm() {
  const t = useTranslations("validation");

  return useForm<RefundInputs>({
    resolver: yupResolver(buildRefundSchema(t)),
    defaultValues: { reason: "" },
  });
}
