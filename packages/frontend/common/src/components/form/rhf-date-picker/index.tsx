"use client";

import { useMemo } from "react";
import { parseDate } from "@internationalized/date";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Controller, useFormContext } from "react-hook-form";
import {
  Calendar,
  DateField,
  DatePicker,
  Description,
  FieldError,
  Label,
} from "../../../ui";

const MIN_DATE = parseDate("1900-01-01");

/** A date field whose form value is `YYYY-MM-DD`, or `""` for no date. */
export function RHFDatePicker({
  name,
  label,
  maxDate,
  helperText,
}: {
  name: string;
  label: string;
  /** Last day the calendar offers, as `YYYY-MM-DD`. */
  maxDate: string;
  helperText?: string;
}) {
  const { control } = useFormContext();
  const max = useMemo(() => parseDate(maxDate), [maxDate]);

  return (
    <Controller
      control={control}
      name={name}
      render={({
        field: { value, onChange, onBlur },
        fieldState: { error },
      }) => (
        <DatePicker
          className="w-full"
          name={name}
          value={value ? parseDate(value) : null}
          onChange={(date) => onChange(date?.toString() ?? "")}
          onBlur={onBlur}
          isInvalid={!!error}
          minValue={MIN_DATE}
          maxValue={max}
        >
          <Label>{label}</Label>
          <DateField.Group fullWidth>
            <DateField.Input>
              {(segment) => <DateField.Segment segment={segment} />}
            </DateField.Input>
            <DateField.Suffix>
              <DatePicker.Trigger>
                <DatePicker.TriggerIndicator>
                  <CalendarIcon aria-hidden="true" className="size-4" />
                </DatePicker.TriggerIndicator>
              </DatePicker.Trigger>
            </DateField.Suffix>
          </DateField.Group>
          {error ? (
            <FieldError>{error.message}</FieldError>
          ) : (
            helperText && <Description>{helperText}</Description>
          )}
          <DatePicker.Popover>
            {/* HeroUI's Calendar ignores the picker's range, so it is given again. */}
            <Calendar aria-label={label} minValue={MIN_DATE} maxValue={max}>
              <Calendar.Header>
                <Calendar.YearPickerTrigger>
                  <Calendar.YearPickerTriggerHeading />
                  <Calendar.YearPickerTriggerIndicator>
                    <ChevronRight aria-hidden="true" className="size-4" />
                  </Calendar.YearPickerTriggerIndicator>
                </Calendar.YearPickerTrigger>
                <Calendar.NavButton slot="previous">
                  <ChevronLeft
                    aria-hidden="true"
                    className="size-4 rtl:rotate-180"
                  />
                </Calendar.NavButton>
                <Calendar.NavButton slot="next">
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 rtl:rotate-180"
                  />
                </Calendar.NavButton>
              </Calendar.Header>
              {/* Short Arabic day names are full words and overlap. */}
              <Calendar.Grid weekdayStyle="narrow">
                <Calendar.GridHeader>
                  {(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}
                </Calendar.GridHeader>
                <Calendar.GridBody>
                  {(date) => <Calendar.Cell date={date} />}
                </Calendar.GridBody>
              </Calendar.Grid>
              <Calendar.YearPickerGrid>
                <Calendar.YearPickerGridBody>
                  {({ year }) => <Calendar.YearPickerCell year={year} />}
                </Calendar.YearPickerGridBody>
              </Calendar.YearPickerGrid>
            </Calendar>
          </DatePicker.Popover>
        </DatePicker>
      )}
    />
  );
}
