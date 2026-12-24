"use client";

import { useForm, type Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { Lecture } from "../../../../types/api/courses";
import { buildLectureSchema, type LectureInputs } from "./lecture-schema";

export function useLectureForm(
  lecture: Lecture | undefined,
  needsBody: boolean,
) {
  const t = useTranslations("validation");

  return useForm<LectureInputs>({
    resolver: yupResolver(
      buildLectureSchema(t, needsBody),
    ) as unknown as Resolver<LectureInputs>,
    defaultValues: {
      title: lecture?.title ?? "",
      description: lecture?.description ?? "",
      is_demo: lecture?.is_demo ?? false,
      content: lecture?.content ?? "",
      video: lecture?.video_id ? { id: lecture.video_id } : null,
    },
  });
}
