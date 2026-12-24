"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import { buildAcademySchema, type AcademyInputs } from "./academy-schema";

export function useAcademyForm() {
  const t = useTranslations("validation");

  return useForm<AcademyInputs>({
    resolver: yupResolver(buildAcademySchema(t)),
    defaultValues: {
      academy_name: "",
      academy_description: "",
      academy_logo: undefined,
    },
  });
}
