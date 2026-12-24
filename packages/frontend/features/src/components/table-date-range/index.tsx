"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@repo/frontend/ui";
import { DateRangePicker } from "@repo/frontend/components/date-range-picker";
import { SEARCH_DEBOUNCE_MS } from "../../configs/search";
import { useQueryState } from "../../hooks/use-query-state";
import { toDayRange } from "../../utils/day-range";

/** Keeps a range of days of a table in the URL, as `from` and `to`. */
export function TableDateRange({ label }: { label: string }) {
  const t = useTranslations("table");
  const { searchParams, setQuery } = useQueryState();
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;
  const [value, setValue] = useState(() => toDayRange(from, to) ?? null);

  // Keeps the field in step when the URL changes from elsewhere.
  useEffect(() => {
    setValue(toDayRange(from, to) ?? null);
  }, [from, to]);

  // Typing passes through days nobody means, so the URL waits for a pause.
  useEffect(() => {
    if (value?.from === from && value?.to === to) return;
    if (value && !toDayRange(value.from, value.to)) return;

    const timer = setTimeout(
      () => setQuery({ from: value?.from, to: value?.to }),
      SEARCH_DEBOUNCE_MS,
    );

    return () => clearTimeout(timer);
  }, [value, from, to, setQuery]);

  return (
    <div className="flex w-full items-center gap-1 sm:w-auto">
      <DateRangePicker
        className="min-w-0 flex-1 sm:w-72 sm:flex-none"
        label={label}
        value={value}
        onChange={setValue}
      />
      {value && (
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          aria-label={t("clearDates")}
          onPress={() => setValue(null)}
        >
          <X aria-hidden />
        </Button>
      )}
    </div>
  );
}
