"use client";

import { useTranslations } from "next-intl";
import { PageWrapper } from "../../../components/page-wrapper";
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
    : only && others.length === 0
      ? t(only)
      : t("title");

  return (
    <PageWrapper
      align="center"
      title={title}
      description={state.q ? undefined : t("description")}
    >
      <div className="flex flex-col gap-8">
        {/* A new applied state starts the form again, also on "back". */}
        <SearchFilters
          key={JSON.stringify(state)}
          state={state}
          today={today}
        />
        <div>
          {only && others.length === 0 ? (
            results[only]
          ) : (
            <div className="flex flex-col gap-12">
              {state.types.map((type) => (
                <SearchSection key={type} type={type} state={state} />
              ))}
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
