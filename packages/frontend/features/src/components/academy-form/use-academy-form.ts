"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { Academy } from "../../types/api/academies";
import {
  buildAcademyFormSchema,
  type AcademyFormInputs,
} from "./academy-form-schema";

export function useAcademyForm(academy?: Academy) {
  const t = useTranslations("validation");

  return useForm<AcademyFormInputs>({
    resolver: yupResolver(buildAcademyFormSchema(t)),
    defaultValues: {
      name: academy?.name ?? "",
      description: academy?.description ?? "",
      logo: academy?.logo ?? null,
    },
  });
}
