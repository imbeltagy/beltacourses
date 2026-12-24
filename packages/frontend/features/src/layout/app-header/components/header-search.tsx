"use client";

import { useSearchParams } from "next/navigation";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { SearchBox } from "./search-box";

/** A new page closes the panel and, on the search page, shows its text. */
export function HeaderSearch() {
  const pathname = usePathname();
  const query = useSearchParams().get("q") ?? "";
  const shown = pathname === "/search" ? query : "";

  return <SearchBox key={`${pathname} ${shown}`} initialText={shown} />;
}
