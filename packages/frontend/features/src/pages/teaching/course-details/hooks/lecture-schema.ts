import type { useTranslations } from "next-intl";
import * as yup from "yup";
import {
  DESCRIPTION_MAX_LENGTH,
  LECTURE_CONTENT_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from "../../../../configs/courses";
import type { VideoValue } from "../../../../components/video-field/types";

type T = ReturnType<typeof useTranslations<"validation">>;

/** In a published course a lecture needs text or a video. */
export const buildLectureSchema = (t: T, needsBody: boolean) =>
  yup.object({
    title: yup
      .string()
      .trim()
      .max(TITLE_MAX_LENGTH, t("titleMax", { max: TITLE_MAX_LENGTH }))
      .required(t("titleRequired")),
    description: yup
      .string()
      .trim()
      .max(
        DESCRIPTION_MAX_LENGTH,
        t("descriptionMax", { max: DESCRIPTION_MAX_LENGTH }),
      )
      .default(""),
    is_demo: yup.boolean().default(false),
    content: yup
      .string()
      .max(
        LECTURE_CONTENT_MAX_LENGTH,
        t("textMax", { max: LECTURE_CONTENT_MAX_LENGTH }),
      )
      .default("")
      .when("video", ([video], schema) =>
        needsBody && !video
          ? schema.test("body", t("lectureBodyRequired"), (value) =>
              Boolean(value?.trim()),
            )
          : schema,
      ),
    video: yup.mixed<VideoValue>().nullable().default(null),
  });

export type LectureInputs = {
  title: string;
  description: string;
  is_demo: boolean;
  content: string;
  video: VideoValue | null;
};
