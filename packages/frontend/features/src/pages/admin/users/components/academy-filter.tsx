"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Autocomplete, ListBox, SearchField } from "@repo/frontend/ui";
import { useCan } from "../../../../hooks/use-can";
import { useQueryState } from "../../../../hooks/use-query-state";
import { ACADEMY_PARAM, ALL_ACADEMIES } from "../constants";
import { useAcademyOptions } from "../hooks/use-academy-options";
import { useSelectedAcademyLabel } from "../hooks/use-selected-academy-label";

export function AcademyFilter({
  academyId,
}: {
  academyId: string | undefined;
}) {
  const can = useCan();

  return can("academies:read") ? <AcademySelect academyId={academyId} /> : null;
}

function AcademySelect({ academyId }: { academyId: string | undefined }) {
  const t = useTranslations("admin.users");
  const { setQuery } = useQueryState();
  const [isOpen, setIsOpen] = useState(false);
  const { search, setSearch, options, message } = useAcademyOptions({ isOpen });
  const label = useSelectedAcademyLabel(academyId);

  return (
    <Autocomplete
      className="w-full sm:w-[190px]"
      aria-label={t("filterByAcademy")}
      value={academyId ?? ALL_ACADEMIES}
      onChange={(id) =>
        setQuery({
          [ACADEMY_PARAM]:
            id === null || id === ALL_ACADEMIES ? undefined : String(id),
        })
      }
      isOpen={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) setSearch("");
      }}
    >
      <Autocomplete.Trigger>
        {/* The chosen academy may be missing from the options, so the label is not read from them. */}
        <Autocomplete.Value className="min-w-0 truncate data-[placeholder=true]:text-current">
          {label}
        </Autocomplete.Value>
        <Autocomplete.Indicator />
      </Autocomplete.Trigger>
      <Autocomplete.Popover>
        <Autocomplete.Filter inputValue={search} onInputChange={setSearch}>
          <SearchField
            // Opening the list is a request to search it.
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            variant="secondary"
            aria-label={t("searchAcademies")}
          >
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder={t("searchAcademies")} />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
          <ListBox items={options}>
            {({ id, name }) => (
              <ListBox.Item id={id} textValue={name}>
                <span className="min-w-0 truncate">{name}</span>
                <ListBox.ItemIndicator />
              </ListBox.Item>
            )}
          </ListBox>
        </Autocomplete.Filter>
        <p
          role="status"
          className="text-muted px-4 pb-3 text-center text-sm empty:pb-0"
        >
          {message}
        </p>
      </Autocomplete.Popover>
    </Autocomplete>
  );
}
