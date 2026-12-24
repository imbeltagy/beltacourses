"use client";

import { useTranslations } from "next-intl";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import type {
  CourseDetails,
  PublishRequirement,
} from "../../../../types/api/courses";
import { withQuery } from "../../../../utils/with-query";

/** What a draft needs, and where to fix each missing thing. */
export function PublishChecklist({ course }: { course: CourseDetails }) {
  const t = useTranslations("courses.checklist");
  const { id, academy, author, missing_to_publish, empty_lecture_ids } = course;
  const isMissing = (requirement: PublishRequirement) =>
    missing_to_publish.includes(requirement);
  const page = `/teaching/${id}`;
  const curriculum = withQuery(page, { tab: "curriculum" });

  const emptyLectures = course.modules
    .flatMap(({ lectures }) => lectures)
    .filter((lecture) => empty_lecture_ids.includes(lecture.id));

  return (
    <ul className="flex flex-col gap-3">
      <Item isDone label={t("details")} />
      <Item
        isDone={!isMissing("price")}
        label={isMissing("price") ? t("noPrice") : t("price")}
      />
      <Item
        isDone={!isMissing("lectures")}
        label={isMissing("lectures") ? t("noLectures") : t("lectures")}
        fixHref={isMissing("lectures") ? curriculum : undefined}
      />
      {emptyLectures.length === 0 ? (
        <Item isDone={!isMissing("lectures")} label={t("content")} />
      ) : (
        emptyLectures.map((lecture) => (
          <Item
            key={lecture.id}
            isDone={false}
            label={t("emptyLecture", { title: lecture.title })}
            fixHref={withQuery(page, {
              tab: "curriculum",
              lecture: lecture.id,
            })}
          />
        ))
      )}
      {academy && author && (
        <Item
          isDone={!isMissing("profit_share")}
          label={isMissing("profit_share") ? t("noShare") : t("share")}
          fixHref={
            isMissing("profit_share") &&
            course.permissions.includes("courses:publish")
              ? withQuery(`/academies/${academy.id}`, { tab: "members" })
              : undefined
          }
        />
      )}
    </ul>
  );
}

function Item({
  isDone,
  label,
  fixHref,
}: {
  isDone: boolean;
  label: string;
  fixHref?: string;
}) {
  const t = useTranslations("courses.checklist");
  const Icon = isDone ? CircleCheck : TriangleAlert;

  return (
    <li className="flex items-center gap-3">
      <Icon
        aria-hidden
        className={`size-5 shrink-0 ${isDone ? "text-success" : "text-warning"}`}
      />
      <span className="min-w-0 flex-1 wrap-anywhere">
        <span className="sr-only">{isDone ? t("done") : t("missing")} </span>
        {label}
      </span>
      {fixHref && (
        <Link
          href={fixHref}
          aria-label={t("fixNamed", { item: label })}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {t("fix")}
        </Link>
      )}
    </li>
  );
}
