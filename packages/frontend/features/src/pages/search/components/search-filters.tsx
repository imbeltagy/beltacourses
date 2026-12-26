"use client";

import { useState } from "react";
import { Controller } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Check, SlidersHorizontal } from "lucide-react";
import { Button, Checkbox, Label } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFDatePicker } from "@repo/frontend/components/form/rhf-date-picker";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { cn } from "@repo/frontend/utils";
import { SEARCH_TYPES, type SearchState } from "../../../utils/search-query";
import { useSearchFiltersSubmit } from "../hooks/use-search-filters-submit";

const LEGEND = "text-muted mb-2 text-xs font-medium";
const HIDDEN_LABEL = { label: { className: "sr-only" } };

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
    <section
      aria-label={t("filters")}
      className="md:bg-secondary md:rounded-2xl md:p-4"
    >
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
        className={cn(
          "max-md:bg-secondary flex-wrap items-start gap-x-6 gap-y-4 max-md:mt-4 max-md:rounded-2xl max-md:p-4 md:flex",
          isOpen ? "flex" : "hidden",
        )}
      >
        <TypeFields isCoursesOnly={isCoursesOnly} />

        <fieldset className="max-md:w-full">
          <legend className={LEGEND}>{t("price")}</legend>
          <div className="flex items-start gap-2">
            {(["price_from", "price_to"] as const).map((name) => (
              <div key={name} className="w-full md:w-22">
                <RHFInput
                  name={name}
                  label={t(name === "price_from" ? "from" : "to")}
                  slotProps={HIDDEN_LABEL}
                  placeholder={t(name === "price_from" ? "from" : "to")}
                  inputMode="decimal"
                  className="h-9 rtl:text-end"
                  dir="ltr"
                />
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset className="max-md:w-full">
          <legend className={LEGEND}>{t("published")}</legend>
          <div className="flex items-start gap-2 max-sm:flex-col [&_[data-slot=label]]:sr-only">
            {(["from", "to"] as const).map((name) => (
              <div key={name} className="w-full md:w-40">
                <RHFDatePicker name={name} label={t(name)} maxDate={today} />
              </div>
            ))}
          </div>
        </fieldset>

        <div className="ms-auto flex flex-wrap gap-1 max-md:w-full md:pt-6">
          <Button type="submit">{t("apply")}</Button>
          <Button variant="ghost" onPress={reset}>
            {t("reset")}
          </Button>
          <Button variant="ghost" onPress={clear}>
            {t("clear")}
          </Button>
        </div>
      </Form>
    </section>
  );
}

function TypeFields({ isCoursesOnly }: { isCoursesOnly: boolean }) {
  const t = useTranslations("search");

  return (
    <Controller
      name="types"
      render={({ field: { value, onChange }, fieldState: { error } }) => (
        <fieldset className="max-md:w-full">
          <legend className={LEGEND}>{t("show")}</legend>
          <div className="flex flex-wrap gap-2">
            {SEARCH_TYPES.map((type) => {
              const isSelected = isCoursesOnly
                ? type === "courses"
                : value.includes(type);

              return (
                <Checkbox
                  key={type}
                  isDisabled={isCoursesOnly && type !== "courses"}
                  isSelected={isSelected}
                  onChange={(checked) =>
                    onChange(
                      SEARCH_TYPES.filter((other) =>
                        other === type ? checked : value.includes(other),
                      ),
                    )
                  }
                >
                  <Checkbox.Content
                    className={cn(
                      "rounded-control data-focus-visible:ring-focus h-9 gap-2 border px-3.5 data-focus-visible:ring-2 data-focus-visible:ring-offset-2",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-card hover:bg-default",
                    )}
                  >
                    {isSelected && <Check aria-hidden className="size-4" />}
                    <Label className="text-inherit">{t(type)}</Label>
                  </Checkbox.Content>
                </Checkbox>
              );
            })}
          </div>
          {isCoursesOnly && (
            <p className="text-muted mt-2 max-w-xs text-xs" role="status">
              {t("coursesOnly")}
            </p>
          )}
          {error && <p className="text-danger mt-2 text-xs">{error.message}</p>}
        </fieldset>
      )}
    />
  );
}
