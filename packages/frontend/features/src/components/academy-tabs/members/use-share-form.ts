"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import { buildShareSchema, type ShareInputs } from "./share-schema";

export function useShareForm(share: number | null | undefined) {
  const t = useTranslations("validation");

  return useForm<ShareInputs>({
    resolver: yupResolver(buildShareSchema(t)),
    defaultValues: { share: share?.toString() ?? "" },
  });
}
