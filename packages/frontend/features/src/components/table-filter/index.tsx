"use client";

import { Select } from "@repo/frontend/ui";
import { useQueryState } from "../../hooks/use-query-state";
import { ALL } from "./constants";

/** A select that keeps one filter of a table in the URL. */
export function TableFilter({
  name,
  label,
  allLabel,
  options,
}: {
  /** The query parameter that holds the filter. */
  name: string;
  label: string;
  allLabel: string;
  options: { id: string; label: string }[];
}) {
  const { searchParams, setQuery } = useQueryState();
  const value = searchParams.get(name) ?? ALL;
  const allOptions = [{ id: ALL, label: allLabel }, ...options];

  return (
    <Select
      className="w-full sm:w-[190px]"
      aria-label={label}
      placeholder={allLabel}
      options={allOptions}
      identifier={(option) => option.id}
      value={allOptions.find((option) => option.id === value) ?? null}
      onSelect={({ id }) => setQuery({ [name]: id === ALL ? undefined : id })}
      renderListItem={(option) => option.label}
      renderLabel={(option) => option.label}
    />
  );
}
