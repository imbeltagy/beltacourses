import type { ComponentProps } from "react";
import { cn } from "../utils";

export function FileInput({
  className,
  ...props
}: Omit<ComponentProps<"input">, "type" | "value">) {
  return (
    <input
      type="file"
      className={cn(
        "flex h-9 w-full min-w-0 rounded-field border border-(--field-border) bg-field px-3 text-sm text-field-foreground shadow-field outline-none transition-colors",
        "file:me-3 file:h-full file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        "focus-visible:ring-2 focus-visible:ring-focus",
        "aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
