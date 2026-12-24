"use client";

import { useForm, type Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { CourseDetails } from "../../../../types/api/courses";
import { centsToInput } from "../../../../utils/price";
import {
  buildEditCourseSchema,
  type EditCourseInputs,
} from "./edit-course-schema";

export function useEditCourseForm(course: CourseDetails) {
  const t = useTranslations("validation");

  return useForm<EditCourseInputs>({
    resolver: yupResolver(
      buildEditCourseSchema(t, course.price_cents !== null),
    ) as unknown as Resolver<EditCourseInputs>,
    defaultValues: {
      title: course.title,
      description: course.description,
      thumbnail: course.thumbnail,
      price: centsToInput(course.price_cents),
    },
  });
}
