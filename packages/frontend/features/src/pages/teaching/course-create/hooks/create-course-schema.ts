import type { useTranslations } from "next-intl";
import * as yup from "yup";
import {
  buildCourseFields,
  type CourseFieldsInputs,
} from "../../../../components/course-form/course-form-schema";

type T = ReturnType<typeof useTranslations<"validation">>;

/** The owner of a course that belongs to no academy. `RHFSelect` needs a value. */
export const OWN_COURSE = "own";

export const buildCreateCourseSchema = (t: T) =>
  yup.object({
    owner: yup.string().required(t("ownerRequired")),
    ...buildCourseFields(t),
  });

export type CreateCourseInputs = CourseFieldsInputs & { owner: string };
