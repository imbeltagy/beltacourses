import { DEFAULT_PAGE_SIZE, PAGE_SIZES } from "../types/api/common";

/** As strict as the API, which refuses an id with a wrong version or variant. */
const UUID =
  /^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export type SearchParams = Record<string, string | string[] | undefined>;

/** The list state every table keeps in the URL. */
export type ListState = {
  page: number;
  limit: number;
  search?: string;
};

/** Anything the API would refuse is dropped rather than forwarded. */
export function parseListState(params: SearchParams): ListState {
  return {
    page: toPositiveInt(params.page) ?? 1,
    limit:
      PAGE_SIZES.find((size) => String(size) === params.limit) ??
      DEFAULT_PAGE_SIZE,
    search: typeof params.search === "string" ? params.search : undefined,
  };
}

/** The value when it is one of `values`, otherwise `undefined`. */
export function toOneOf<T extends string>(
  values: readonly T[],
  value: unknown,
): T | undefined {
  return values.find((candidate) => candidate === value);
}

/** The value when it is a UUID, otherwise `undefined`. */
export function toUuid(value: unknown): string | undefined {
  return typeof value === "string" && UUID.test(value) ? value : undefined;
}

function toPositiveInt(value: unknown): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}
