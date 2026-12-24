import type { useTranslations } from "next-intl";
import * as yup from "yup";
import {
  buildCourseFields,
  type CourseFieldsInputs,
} from "../../../../components/course-form/course-form-schema";

type T = ReturnType<typeof useTranslations<"validation">>;

export const buildEditCourseSchema = (t: T) => yup.object(buildCourseFields(t));

export type EditCourseInputs = CourseFieldsInputs;
