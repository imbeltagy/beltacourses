import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";

export function NewCourseLink({ academyId }: { academyId?: string }) {
  const t = useTranslations("courses.list");

  return (
    <Link
      href={
        academyId ? `/teaching/new?academy_id=${academyId}` : "/teaching/new"
      }
      className={buttonVariants({ variant: "primary" })}
    >
      <Plus aria-hidden="true" />
      {t("newCourse")}
    </Link>
  );
}
