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
      introduction: course.introduction ?? "",
      intro_video: course.intro_video_id ? { id: course.intro_video_id } : null,
      price: centsToInput(course.price_cents),
    },
  });
}
