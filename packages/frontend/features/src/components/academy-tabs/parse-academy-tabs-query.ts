import { parseListState, type SearchParams } from "../../utils/list-query";
import type { AcademyTabsQuery } from "./types";

export function parseAcademyTabsQuery(params: SearchParams): AcademyTabsQuery {
  return {
    ...parseListState(params),
    tab: toText(params.tab),
    role: toText(params.role),
    status: toText(params.status),
    author_id: toText(params.author_id),
  };
}

const toText = (value: SearchParams[string]) =>
  typeof value === "string" ? value : undefined;
