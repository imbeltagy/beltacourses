"use client";

import { useTranslations } from "next-intl";
import { Skeleton } from "@repo/frontend/ui";
import { ErrorAlert } from "@repo/frontend/components/error-alert";
import { Link } from "@repo/frontend/i18n/navigation";
import { useListCatalogueAcademies } from "../../../api/hooks/catalogue/list-catalogue-academies-hook";
import { useListCatalogueCourses } from "../../../api/hooks/catalogue/list-catalogue-courses-hook";
import { useListCatalogueTeachers } from "../../../api/hooks/catalogue/list-catalogue-teachers-hook";
import { academyCard, teacherCard } from "../../../components/catalogue-lists";
import { COURSE_GRID, CourseCard } from "../../../components/course-card";
import { PROFILE_GRID } from "../../../components/profile-card";
import { TableEmpty } from "../../../components/table-empty";
import { errorCode } from "../../../utils/action-error";
import { SECTION_SIZE } from "../../../configs/search";
import { localizeError } from "../../../utils/localize-error";
import {
  searchPath,
  type SearchState,
  type SearchType,
} from "../../../utils/search-query";

/** The first results of one type, with a link to all of them. */
export function SearchSection({
  type,
  state,
}: {
  type: SearchType;
  state: SearchState;
}) {
  const Results = SECTIONS[type];

  return <Results q={state.q} href={searchPath({ ...state, types: [type] })} />;
}

type SectionProps = { q: string; href: string };

const sectionQuery = (q: string) => ({
  search: q || undefined,
  limit: SECTION_SIZE,
});

function Courses({ q, href }: SectionProps) {
  const t = useTranslations("catalogue");
  const { data, error } = useListCatalogueCourses(sectionQuery(q));

  return (
    <SectionBody
      type="courses"
      href={href}
      error={error}
      rows={data?.data}
      empty={t("noCourses")}
    >
      <ul className={COURSE_GRID}>
        {data?.data.map((course) => (
          <li key={course.id}>
            <CourseCard course={course} />
          </li>
        ))}
      </ul>
    </SectionBody>
  );
}

function Teachers({ q, href }: SectionProps) {
  const t = useTranslations("catalogue");
  const { data, error } = useListCatalogueTeachers(sectionQuery(q));

  return (
    <SectionBody
      type="teachers"
      href={href}
      error={error}
      rows={data?.data}
      empty={t("noTeachers")}
    >
      <ul className={PROFILE_GRID}>
        {data?.data.map((teacher) => (
          <li key={teacher.id}>{teacherCard(teacher)}</li>
        ))}
      </ul>
    </SectionBody>
  );
}

function Academies({ q, href }: SectionProps) {
  const t = useTranslations("catalogue");
  const { data, error } = useListCatalogueAcademies(sectionQuery(q));

  return (
    <SectionBody
      type="academies"
      href={href}
      error={error}
      rows={data?.data}
      empty={t("noAcademies")}
    >
      <ul className={PROFILE_GRID}>
        {data?.data.map((academy) => (
          <li key={academy.id}>{academyCard(academy)}</li>
        ))}
      </ul>
    </SectionBody>
  );
}

const SECTIONS = {
  courses: Courses,
  teachers: Teachers,
  academies: Academies,
};

function SectionBody({
  type,
  href,
  error,
  rows,
  empty,
  children,
}: {
  type: SearchType;
  /** The page with all results of this type. */
  href: string;
  error: Error | null;
  rows: unknown[] | undefined;
  empty: string;
  children: React.ReactNode;
}) {
  const t = useTranslations("search");
  const tErrors = useTranslations("errors");
  const code = errorCode(error);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t(type)}</h2>
        {!!rows?.length && (
          <Link
            href={href}
            aria-label={t("seeMoreOf", { type: t(type) })}
            className="text-accent text-sm font-medium hover:underline"
          >
            {t("seeMore")}
          </Link>
        )}
      </div>
      {code ? (
        <ErrorAlert message={localizeError(tErrors, code, "search")} />
      ) : !rows ? (
        <Skeleton className="h-24 w-full" />
      ) : rows.length === 0 ? (
        <TableEmpty message={empty} />
      ) : (
        children
      )}
    </section>
  );
}
