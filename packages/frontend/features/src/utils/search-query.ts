import { isValidDay } from "./is-valid-day";
import type { SearchParams } from "./list-query";
import { isValidPriceBound } from "./price";
import { withQuery } from "./with-query";

export const SEARCH_TYPES = ["courses", "teachers", "academies"] as const;
export type SearchType = (typeof SEARCH_TYPES)[number];

/** The applied state of the search page. Prices are dollars as typed. */
export type SearchState = {
  q: string;
  types: SearchType[];
  price_from: string;
  price_to: string;
  from: string;
  to: string;
};

/** Price and date apply only to courses. */
export const hasCourseFilter = (
  state: Pick<SearchState, "price_from" | "price_to" | "from" | "to">,
) => !!(state.price_from || state.price_to || state.from || state.to);

const text = (value: SearchParams[string]) =>
  typeof value === "string" ? value.trim() : "";

export function parseSearchState(params: SearchParams): SearchState {
  const price = (name: string) => {
    const value = text(params[name]);
    return isValidPriceBound(value) ? value : "";
  };
  const day = (name: string) => {
    const value = text(params[name]);
    return isValidDay(value) ? value : "";
  };
  const state = {
    q: text(params.q).slice(0, SEARCH_MAX_LENGTH),
    price_from: price("price_from"),
    price_to: price("price_to"),
    from: day("from"),
    to: day("to"),
  };
  // A range that ends before it starts is what the API refuses.
  if (Number(state.price_to || Infinity) < Number(state.price_from || 0)) {
    state.price_to = "";
  }
  if (state.to && state.from > state.to) state.to = "";

  const asked = text(params.types).split(",");
  const types = SEARCH_TYPES.filter((type) => asked.includes(type));

  return {
    ...state,
    types: hasCourseFilter(state)
      ? ["courses"]
      : types.length > 0
        ? types
        : [...SEARCH_TYPES],
  };
}

export const SEARCH_MAX_LENGTH = 150;

export function searchPath({ types, ...state }: Partial<SearchState>) {
  const isEveryType = !types || types.length === SEARCH_TYPES.length;

  return withQuery("/search", {
    q: state.q || undefined,
    types: isEveryType ? undefined : types.join(","),
    price_from: state.price_from || undefined,
    price_to: state.price_to || undefined,
    from: state.from || undefined,
    to: state.to || undefined,
  });
}
