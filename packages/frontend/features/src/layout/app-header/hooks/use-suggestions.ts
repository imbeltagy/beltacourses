"use client";

import { useTranslations } from "next-intl";
import { useListCatalogueAcademies } from "../../../api/hooks/catalogue/list-catalogue-academies-hook";
import { useListCatalogueCourses } from "../../../api/hooks/catalogue/list-catalogue-courses-hook";
import { useListCatalogueTeachers } from "../../../api/hooks/catalogue/list-catalogue-teachers-hook";
import { useByline } from "../../../hooks/use-byline";
import { usePriceLabel } from "../../../hooks/use-price-label";
import type { SearchType } from "../../../utils/search-query";

const SUGGESTION_COUNT = 3;

export type Suggestion = {
  href: string;
  name: string;
  detail: string;
  price?: string;
  imageUrl: string | undefined;
  isCourse?: boolean;
};

export type Suggestions = {
  groups: { type: SearchType; items: Suggestion[] }[];
  isPending: boolean;
  error: boolean;
};

/** The first results of each type. Every text has its own cache entry, so a late answer never wins. */
export function useSuggestions(search: string): Suggestions {
  const t = useTranslations("catalogue");
  const byline = useByline();
  const priceLabel = usePriceLabel();
  const query = { search, limit: SUGGESTION_COUNT };
  const options = { enabled: !!search };
  const courses = useListCatalogueCourses(query, options);
  const teachers = useListCatalogueTeachers(query, options);
  const academies = useListCatalogueAcademies(query, options);
  const lists = [courses, teachers, academies];
  const coursesCount = (count: number) => t("coursesCount", { count });

  const groups: Suggestions["groups"] = [
    {
      type: "courses",
      items: (courses.data?.data ?? []).map((course) => ({
        href: `/courses/${course.id}`,
        name: course.title,
        detail: byline(course),
        price: priceLabel(course.price_cents),
        imageUrl: course.thumbnail.url,
        isCourse: true,
      })),
    },
    {
      type: "teachers",
      items: (teachers.data?.data ?? []).map((teacher) => ({
        href: `/teachers/${teacher.id}`,
        name: teacher.name,
        detail: coursesCount(teacher.courses_count),
        imageUrl: teacher.avatar?.url,
      })),
    },
    {
      type: "academies",
      items: (academies.data?.data ?? []).map((academy) => ({
        href: `/academies/${academy.id}/public`,
        name: academy.name,
        detail: coursesCount(academy.courses_count),
        imageUrl: academy.logo?.url,
      })),
    },
  ];

  return {
    groups: groups.filter((group) => group.items.length > 0),
    isPending: !!search && lists.some((list) => list.isLoading),
    error: lists.some((list) => list.isError),
  };
}
