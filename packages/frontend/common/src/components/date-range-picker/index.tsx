"use client";

import { parseDate } from "@internationalized/date";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DateField, DateRangePicker as Picker, RangeCalendar } from "../../ui";

/** Both ends as `YYYY-MM-DD`, the last day included. */
export type DayRange = { from: string; to: string };

/** Two days in one field. It answers `null` once an end is emptied. */
export function DateRangePicker({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: DayRange | null;
  onChange: (range: DayRange | null) => void;
  className?: string;
}) {
  return (
    <Picker
      aria-label={label}
      className={className}
      value={
        value && { start: parseDate(value.from), end: parseDate(value.to) }
      }
      onChange={(range) =>
        onChange(
          range && { from: range.start.toString(), to: range.end.toString() },
        )
      }
    >
      <DateField.Group fullWidth>
        <DateField.InputContainer>
          <DateField.Input slot="start">
            {(segment) => <DateField.Segment segment={segment} />}
          </DateField.Input>
          <Picker.RangeSeparator />
          <DateField.Input slot="end">
            {(segment) => <DateField.Segment segment={segment} />}
          </DateField.Input>
        </DateField.InputContainer>
        <DateField.Suffix>
          <Picker.Trigger>
            <Picker.TriggerIndicator />
          </Picker.Trigger>
        </DateField.Suffix>
      </DateField.Group>
      <Picker.Popover>
        <RangeCalendar aria-label={label}>
          <RangeCalendar.Header>
            <RangeCalendar.NavButton slot="previous">
              <ChevronLeft aria-hidden className="size-4 rtl:rotate-180" />
            </RangeCalendar.NavButton>
            <RangeCalendar.Heading />
            <RangeCalendar.NavButton slot="next">
              <ChevronRight aria-hidden className="size-4 rtl:rotate-180" />
            </RangeCalendar.NavButton>
          </RangeCalendar.Header>
          {/* Short Arabic day names are full words and overlap. */}
          <RangeCalendar.Grid weekdayStyle="narrow">
            <RangeCalendar.GridHeader>
              {(day) => (
                <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>
              )}
            </RangeCalendar.GridHeader>
            <RangeCalendar.GridBody>
              {(date) => <RangeCalendar.Cell date={date} />}
            </RangeCalendar.GridBody>
          </RangeCalendar.Grid>
        </RangeCalendar>
      </Picker.Popover>
    </Picker>
  );
}
