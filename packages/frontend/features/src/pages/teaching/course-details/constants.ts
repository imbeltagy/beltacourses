import { toOneOf, toUuid, type SearchParams } from "../../../utils/list-query";

export const COURSE_TABS = ["details", "curriculum", "publish"] as const;
export type CourseTab = (typeof COURSE_TABS)[number];

/** `lecture=new` with `module` is a lecture that is not saved yet. */
export const NEW_LECTURE = "new";

export type CourseQuery = {
  tab: CourseTab;
  lecture?: string;
  module?: string;
};

export const parseCourseQuery = (params: SearchParams): CourseQuery => ({
  tab: toOneOf(COURSE_TABS, params.tab) ?? "details",
  lecture:
    params.lecture === NEW_LECTURE ? NEW_LECTURE : toUuid(params.lecture),
  module: toUuid(params.module),
});

/** The drag types of the outline rows. */
export const MODULE_DRAG = "application/x-course-module";
export const LECTURE_DRAG = "application/x-course-lecture";
/** Nothing accepts it: these rows stay where they are. */
export const FIXED_DRAG = "application/x-course-fixed";
