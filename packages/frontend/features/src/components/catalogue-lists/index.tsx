"use client";

import { useTranslations } from "next-intl";
import { useListAllCatalogueAcademies } from "../../api/hooks/catalogue/list-all-catalogue-academies-hook";
import { useListAllCatalogueCourses } from "../../api/hooks/catalogue/list-all-catalogue-courses-hook";
import { useListAllCatalogueTeachers } from "../../api/hooks/catalogue/list-all-catalogue-teachers-hook";
import type {
  CatalogueAcademy,
  CatalogueTeacher,
  CourseSearchQuery,
  SearchQuery,
} from "../../types/api/catalogue";
import { CourseCard } from "../course-card";
import { InfiniteList } from "../infinite-list";
import { ProfileCard } from "../profile-card";
import { TableEmpty } from "../table-empty";
import { CARD_GRID } from "../../configs/card-grid";

export const teacherCard = ({
  id,
  name,
  avatar,
  courses_count,
}: CatalogueTeacher) => (
  <ProfileCard
    href={`/teachers/${id}`}
    name={name}
    imageUrl={avatar?.url}
    coursesCount={courses_count}
  />
);

export const academyCard = ({
  id,
  name,
  logo,
  courses_count,
}: CatalogueAcademy) => (
  <ProfileCard
    href={`/academies/${id}/public`}
    name={name}
    imageUrl={logo?.url}
    coursesCount={courses_count}
  />
);

export function CourseResults({ query }: { query: CourseSearchQuery }) {
  const t = useTranslations("catalogue");

  return (
    <InfiniteList
      list={useListAllCatalogueCourses(query)}
      renderItem={(course) => <CourseCard course={course} />}
      className={CARD_GRID}
      empty={<TableEmpty message={t("noCourses")} />}
    />
  );
}

export function TeacherResults({ query }: { query: SearchQuery }) {
  const t = useTranslations("catalogue");

  return (
    <InfiniteList
      list={useListAllCatalogueTeachers(query)}
      renderItem={teacherCard}
      className={CARD_GRID}
      empty={<TableEmpty message={t("noTeachers")} />}
    />
  );
}

export function AcademyResults({ query }: { query: SearchQuery }) {
  const t = useTranslations("catalogue");

  return (
    <InfiniteList
      list={useListAllCatalogueAcademies(query)}
      renderItem={academyCard}
      className={CARD_GRID}
      empty={<TableEmpty message={t("noAcademies")} />}
    />
  );
}
