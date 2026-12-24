"use client";

import { useWatch, type SubmitHandler } from "react-hook-form";
import { useRouter } from "@repo/frontend/i18n/navigation";
import {
  hasCourseFilter,
  searchPath,
  type SearchState,
} from "../../../utils/search-query";
import type { SearchFiltersInputs } from "./search-filters-schema";
import { useSearchFiltersForm } from "./use-search-filters-form";

export function useSearchFiltersSubmit(state: SearchState) {
  const router = useRouter();
  const form = useSearchFiltersForm(state);
  const [price_from, price_to, from, to] = useWatch({
    control: form.control,
    name: ["price_from", "price_to", "from", "to"],
  });
  /** While one is set, only courses can be picked. */
  const isCoursesOnly = hasCourseFilter({ price_from, price_to, from, to });

  const submit: SubmitHandler<SearchFiltersInputs> = (filters) => {
    router.push(
      searchPath({
        q: state.q,
        ...filters,
        types: hasCourseFilter(filters) ? ["courses"] : filters.types,
      }),
    );
  };

  return {
    form,
    isCoursesOnly,
    onSubmit: form.handleSubmit(submit),
    reset: () => form.reset(),
    clear: () => {
      form.reset();
      router.push(searchPath({ q: state.q }));
    },
  };
}
