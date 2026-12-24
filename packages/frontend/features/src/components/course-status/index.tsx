import { useTranslations } from "next-intl";
import { StatusBadge } from "@repo/frontend/ui";
import type { CourseStatus } from "../../types/api/courses";

const VARIANTS = {
  draft: "outline",
  published: "default",
  closed: "secondary",
} as const;

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  const t = useTranslations("courses.status");

  return <StatusBadge variant={VARIANTS[status]}>{t(status)}</StatusBadge>;
}
