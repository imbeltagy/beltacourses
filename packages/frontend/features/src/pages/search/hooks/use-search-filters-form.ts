"use client";

import { useForm, type Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { SearchState } from "../../../utils/search-query";
import {
  buildSearchFiltersSchema,
  type SearchFiltersInputs,
} from "./search-filters-schema";

export function useSearchFiltersForm({ q: _q, ...filters }: SearchState) {
  const t = useTranslations("validation");

  return useForm<SearchFiltersInputs>({
    resolver: yupResolver(
      buildSearchFiltersSchema(t),
    ) as unknown as Resolver<SearchFiltersInputs>,
    defaultValues: filters,
  });
}
