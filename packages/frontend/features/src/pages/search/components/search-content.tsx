"use client";

import { useTranslations } from "next-intl";
import { NARROW_PAGE_WIDTH } from "../../../configs/page-width";
import type {
  CourseSearchQuery,
  SearchQuery,
} from "../../../types/api/catalogue";
import { inputToCents } from "../../../utils/price";
import type { SearchState, SearchType } from "../../../utils/search-query";
import {
  AcademyResults,
  CourseResults,
  TeacherResults,
} from "../../../components/catalogue-lists";
import { SearchFilters } from "./search-filters";
import { SearchSection } from "./search-section";

export function SearchContent({
  state,
  today,
}: {
  state: SearchState;
  today: string;
}) {
  const t = useTranslations("search");
  const isCoursesOnly = state.types.join() === "courses";
  const search: SearchQuery = { search: state.q || undefined };
  const courses: CourseSearchQuery = {
    ...search,
    price_min: state.price_from ? inputToCents(state.price_from) : undefined,
    price_max: state.price_to ? inputToCents(state.price_to) : undefined,
    published_from: state.from || undefined,
    published_to: state.to || undefined,
  };
  const results: Record<SearchType, React.ReactNode> = {
    courses: <CourseResults query={courses} />,
    teachers: <TeacherResults query={search} />,
    academies: <AcademyResults query={search} />,
  };
  const [only, ...others] = state.types;
  const title = state.q
    ? t("resultsFor", { query: state.q })
    : isCoursesOnly
      ? t("courses")
      : t("title");

  return (
    <main className={`mx-auto w-full px-4 py-8 sm:px-6 ${NARROW_PAGE_WIDTH}`}>
      <h1 className="mb-6 text-3xl font-bold wrap-anywhere">{title}</h1>
      <div className="flex flex-col gap-8 md:flex-row md:items-start">
        {/* A new applied state starts the form again, also on "back". */}
        <SearchFilters
          key={JSON.stringify(state)}
          state={state}
          today={today}
        />
        <div className="min-w-0 flex-1">
          {only && others.length === 0 ? (
            results[only]
          ) : (
            <div className="flex flex-col gap-8">
              {state.types.map((type) => (
                <SearchSection key={type} type={type} state={state} />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
