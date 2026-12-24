export const ACADEMY_TABS = [
  "overview",
  "courses",
  "members",
  "invitations",
] as const;
export type AcademyTab = (typeof ACADEMY_TABS)[number];
export const FIRST_TAB: AcademyTab = "overview";
