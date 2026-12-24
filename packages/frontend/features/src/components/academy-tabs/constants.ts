export const ACADEMY_TABS = ["details", "members", "invitations"] as const;
export type AcademyTab = (typeof ACADEMY_TABS)[number];
