export const COURSE_TABS = ["overview", "content"] as const;
export type CourseTab = (typeof COURSE_TABS)[number];
