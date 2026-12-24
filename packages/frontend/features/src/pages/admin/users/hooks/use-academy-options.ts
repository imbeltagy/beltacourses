"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useListAcademies } from "../../../../api/hooks/academies/list-academies-hook";
import { SEARCH_DEBOUNCE_MS } from "../../../../configs/search";
import { useDebouncedValue } from "../../../../hooks/use-debounced-value";
import { errorCode } from "../../../../utils/action-error";
import { localizeError } from "../../../../utils/localize-error";
import { ACADEMY_OPTIONS_LIMIT, ALL_ACADEMIES } from "../constants";

/** The options of the academy filter, searched by the API while it is open. */
export function useAcademyOptions({ isOpen }: { isOpen: boolean }) {
  const t = useTranslations("admin.users");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), SEARCH_DEBOUNCE_MS);
  const { data, error } = useListAcademies(
    { limit: ACADEMY_OPTIONS_LIMIT, search: debouncedSearch || undefined },
    { enabled: isOpen },
  );
  const code = errorCode(error);
  const academies = data?.data ?? [];

  return {
    search,
    setSearch,
    options: [
      { id: ALL_ACADEMIES, name: t("allAcademies") },
      ...academies.map(({ id, name }) => ({ id, name })),
    ],
    message: resolveMessage(),
  };

  function resolveMessage(): string | undefined {
    if (code) return localizeError(tErrors, code, "listAcademies");
    if (!data) return tCommon("loading");
    return academies.length === 0 ? t("noAcademyFound") : undefined;
  }
}
