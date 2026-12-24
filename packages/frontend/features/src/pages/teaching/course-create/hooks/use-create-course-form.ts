"use client";

import { useForm, type Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import {
  buildCreateCourseSchema,
  type CreateCourseInputs,
} from "./create-course-schema";

export function useCreateCourseForm(owner: string) {
  const t = useTranslations("validation");

  return useForm<CreateCourseInputs>({
    resolver: yupResolver(
      buildCreateCourseSchema(t),
    ) as unknown as Resolver<CreateCourseInputs>,
    defaultValues: {
      owner,
      title: "",
      description: "",
      thumbnail: null,
      introduction: "",
      intro_video: null,
    },
  });
}
