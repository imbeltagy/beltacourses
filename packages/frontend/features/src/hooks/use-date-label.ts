import { useFormatter } from "next-intl";

export function useDateLabel() {
  const format = useFormatter();

  return {
    date: (value: string) =>
      format.dateTime(new Date(value), { dateStyle: "medium" }),
    dateTime: (value: string) =>
      format.dateTime(new Date(value), {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    time: (value: string) =>
      format.dateTime(new Date(value), { timeStyle: "short" }),
  };
}
