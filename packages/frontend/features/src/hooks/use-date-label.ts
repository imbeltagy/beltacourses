import { useFormatter } from "next-intl";

/**
 * Days are in UTC, like the date filters. A time of day is in the reader's own zone: "reserved until 1:57" is
 * compared with the clock on the wall. Only for data loaded in the browser, whose zone the server does not know.
 */
export function useDateLabel() {
  const format = useFormatter();
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();

  return {
    date: (value: string) =>
      format.dateTime(new Date(value), { dateStyle: "medium" }),
    dateTime: (value: string) =>
      format.dateTime(new Date(value), {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone,
      }),
    time: (value: string) =>
      format.dateTime(new Date(value), { timeStyle: "short", timeZone }),
  };
}
