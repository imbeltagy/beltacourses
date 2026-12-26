import type { useTranslations } from "next-intl";
import * as yup from "yup";
import type { SavedImage } from "@repo/frontend/components/form/image-input";
import {
  COURSE_DESCRIPTION_MAX_LENGTH,
  INTRODUCTION_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "../../configs/courses";
import type { VideoValue } from "../video-field/types";

type T = ReturnType<typeof useTranslations<"validation">>;

/** The fields that a new and an edited course share. */
export const buildCourseFields = (t: T) => ({
  title: yup
    .string()
    .trim()
    .max(TITLE_MAX_LENGTH, t("titleMax", { max: TITLE_MAX_LENGTH }))
    .required(t("titleRequired")),
  description: yup
    .string()
    .trim()
    .max(
      COURSE_DESCRIPTION_MAX_LENGTH,
      t("descriptionMax", { max: COURSE_DESCRIPTION_MAX_LENGTH }),
    )
    .required(t("descriptionRequired")),
  thumbnail: yup
    .mixed<SavedImage>()
    .nullable()
    .default(null)
    .required(t("thumbnailRequired")),
  introduction: yup
    .string()
    .max(
      INTRODUCTION_MAX_LENGTH,
      t("textMax", { max: INTRODUCTION_MAX_LENGTH }),
    )
    .default(""),
  intro_video: yup.mixed<VideoValue>().nullable().default(null),
});

export type CourseFieldsInputs = {
  title: string;
  description: string;
  thumbnail: SavedImage | null;
  introduction: string;
  intro_video: VideoValue | null;
};
