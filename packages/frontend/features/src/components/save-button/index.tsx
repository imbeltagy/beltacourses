"use client";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { Button, buttonVariants, toast } from "@repo/frontend/ui";
import { Link, usePathname } from "@repo/frontend/i18n/navigation";
import { cn } from "@repo/frontend/utils";
import { useListSavedCourses } from "../../api/hooks/learning/list-saved-courses-hook";
import { useToggleSavedCourse } from "../../api/hooks/learning/toggle-saved-course-hook";
import type { CatalogueCourse } from "../../types/api/catalogue";
import { localizeError } from "../../utils/localize-error";
import { withQuery } from "../../utils/with-query";
import { useIsSignedIn } from "../session";

type Props = {
  course: CatalogueCourse;
  /** The icon alone, for a card; otherwise with its words. */
  iconOnly?: boolean;
};

/** A heart that saves a course. A guest is sent to log in and comes back. */
export function SaveButton(props: Props) {
  return useIsSignedIn() ? <Toggle {...props} /> : <LogInToSave {...props} />;
}

const styles = (iconOnly: boolean | undefined) =>
  iconOnly
    ? ({ variant: "outline", size: "sm", isIconOnly: true } as const)
    : ({ variant: "outline", fullWidth: true } as const);

function LogInToSave({ course, iconOnly }: Props) {
  const t = useTranslations("learning");
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const current = search ? `${pathname}?${search}` : pathname;

  return (
    <Link
      href={withQuery("/login", { redirect_to: current })}
      aria-label={
        iconOnly ? t("saveNamed", { title: course.title }) : undefined
      }
      className={buttonVariants(styles(iconOnly))}
    >
      <Heart aria-hidden className="size-4" />
      {!iconOnly && t("save")}
    </Link>
  );
}

function Toggle({ course, iconOnly }: Props) {
  const t = useTranslations("learning");
  const tErrors = useTranslations("errors");
  const { data } = useListSavedCourses();
  const { toggle } = useToggleSavedCourse(course);
  const isSaved = !!data?.some(({ id }) => id === course.id);

  async function press() {
    const result = await toggle();
    if (!result.success) {
      toast.danger(localizeError(tErrors, result.error, "saveCourse"));
    }
  }

  return (
    <Button
      {...styles(iconOnly)}
      isDisabled={!data}
      aria-pressed={isSaved}
      aria-label={
        iconOnly ? t("saveNamed", { title: course.title }) : undefined
      }
      onPress={() => void press()}
    >
      <Heart
        aria-hidden
        className={cn("size-4", isSaved && "fill-accent text-accent")}
      />
      {!iconOnly && (isSaved ? t("saved") : t("save"))}
    </Button>
  );
}
