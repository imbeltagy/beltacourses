"use client";

import { useSearchParams } from "next/navigation";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { parseSearchState, searchPath } from "../../../utils/search-query";
import { SearchBox } from "./search-box";

/** A new page closes the panel and, on the search page, shows its text. */
export function HeaderSearch() {
  const pathname = usePathname();
  const params = useSearchParams();
  const state =
    pathname === "/search"
      ? parseSearchState(Object.fromEntries(params))
      : undefined;
  const shown = state?.q ?? "";

  return (
    <SearchBox
      key={`${pathname} ${shown}`}
      initialText={shown}
      emptyHref={shown ? searchPath({ ...state, q: "" }) : undefined}
    />
  );
}
