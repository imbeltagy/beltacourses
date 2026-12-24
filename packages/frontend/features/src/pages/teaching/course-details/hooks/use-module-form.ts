"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { CourseModule } from "../../../../types/api/courses";
import { buildModuleSchema, type ModuleInputs } from "./module-schema";

export function useModuleForm(module: CourseModule | undefined) {
  const t = useTranslations("validation");

  return useForm<ModuleInputs>({
    resolver: yupResolver(buildModuleSchema(t)),
    defaultValues: {
      title: module?.title ?? "",
      description: module?.description ?? "",
    },
  });
}
