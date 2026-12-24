"use client";

import { useForm, type Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { CourseDetails } from "../../../../types/api/courses";
import {
  buildEditCourseSchema,
  type EditCourseInputs,
} from "./edit-course-schema";

export function useEditCourseForm(course: CourseDetails) {
  const t = useTranslations("validation");

  return useForm<EditCourseInputs>({
    resolver: yupResolver(
      buildEditCourseSchema(t),
    ) as unknown as Resolver<EditCourseInputs>,
    defaultValues: {
      title: course.title,
      description: course.description,
      thumbnail: course.thumbnail,
      introduction: course.introduction ?? "",
      intro_video: course.intro_video_id ? { id: course.intro_video_id } : null,
    },
  });
}
