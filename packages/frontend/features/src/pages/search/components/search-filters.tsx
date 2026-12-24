"use client";

import { useState } from "react";
import { Controller } from "react-hook-form";
import { useTranslations } from "next-intl";
import { SlidersHorizontal } from "lucide-react";
import { Button, Checkbox, Label } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFDatePicker } from "@repo/frontend/components/form/rhf-date-picker";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { SEARCH_TYPES, type SearchState } from "../../../utils/search-query";
import { useSearchFiltersSubmit } from "../hooks/use-search-filters-submit";

export function SearchFilters({
  state,
  today,
}: {
  state: SearchState;
  today: string;
}) {
  const t = useTranslations("search");
  const { form, isCoursesOnly, onSubmit, reset, clear } =
    useSearchFiltersSubmit(state);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <aside aria-label={t("filters")} className="w-full shrink-0 md:w-60">
      <Button
        variant="outline"
        className="md:hidden"
        aria-expanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
      >
        <SlidersHorizontal aria-hidden />
        {t("filters")}
      </Button>
      <Form
        methods={form}
        onSubmit={onSubmit}
        className={`flex-col gap-5 max-md:mt-4 md:flex ${isOpen ? "flex" : "hidden"}`}
      >
        <TypeFields isCoursesOnly={isCoursesOnly} />

        <div className="border-separator border-t pt-4">
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold">{t("price")}</legend>
            <div className="grid grid-cols-2 items-start gap-2">
              <RHFInput
                name="price_from"
                label={t("from")}
                inputMode="decimal"
                dir="ltr"
              />
              <RHFInput
                name="price_to"
                label={t("to")}
                inputMode="decimal"
                dir="ltr"
              />
            </div>
          </fieldset>
        </div>

        <div className="border-separator border-t pt-4">
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-semibold">
              {t("published")}
            </legend>
            <RHFDatePicker name="from" label={t("from")} maxDate={today} />
            <RHFDatePicker name="to" label={t("to")} maxDate={today} />
          </fieldset>
        </div>

        <div className="border-separator flex flex-col gap-2 border-t pt-4">
          <Button type="submit" className="w-full">
            {t("apply")}
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onPress={reset}>
              {t("reset")}
            </Button>
            <Button variant="tertiary" onPress={clear}>
              {t("clear")}
            </Button>
          </div>
        </div>
      </Form>
    </aside>
  );
}

function TypeFields({ isCoursesOnly }: { isCoursesOnly: boolean }) {
  const t = useTranslations("search");

  return (
    <Controller
      name="types"
      render={({ field: { value, onChange }, fieldState: { error } }) => (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">{t("show")}</legend>
          {SEARCH_TYPES.map((type) => {
            const isLocked = isCoursesOnly && type !== "courses";

            return (
              <Checkbox
                key={type}
                isDisabled={isLocked}
                isSelected={
                  isCoursesOnly ? type === "courses" : value.includes(type)
                }
                onChange={(checked) =>
                  onChange(
                    SEARCH_TYPES.filter((other) =>
                      other === type ? checked : value.includes(other),
                    ),
                  )
                }
              >
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  <Label>{t(type)}</Label>
                </Checkbox.Content>
              </Checkbox>
            );
          })}
          {isCoursesOnly && (
            <p className="text-muted text-xs" role="status">
              {t("coursesOnly")}
            </p>
          )}
          {error && <p className="text-danger text-xs">{error.message}</p>}
        </fieldset>
      )}
    />
  );
}
