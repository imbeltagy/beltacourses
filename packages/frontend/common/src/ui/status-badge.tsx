import { Chip } from "@heroui/react";
import type { ComponentProps } from "react";
import { cn } from "../utils";

type StatusBadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "outline"
  | "soft-warning"
  | "soft-danger";

const VARIANTS: Record<
  StatusBadgeVariant,
  Pick<ComponentProps<typeof Chip>, "color" | "variant"> & {
    className?: string;
  }
> = {
  default: { color: "accent", variant: "soft" },
  secondary: {
    color: "default",
    variant: "secondary",
    className: "bg-secondary text-muted-foreground",
  },
  destructive: { color: "danger", variant: "primary" },
  "soft-warning": { color: "warning", variant: "soft" },
  "soft-danger": { color: "danger", variant: "soft" },
  outline: {
    color: "default",
    variant: "tertiary",
    className: "border border-border bg-transparent text-foreground",
  },
};

export function StatusBadge({
  variant = "default",
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof Chip>, "color" | "variant"> & {
  variant?: StatusBadgeVariant;
}) {
  const { className: variantClassName, ...style } = VARIANTS[variant];

  return (
    <Chip
      size="sm"
      className={cn("whitespace-nowrap", variantClassName, className)}
      {...style}
      {...props}
    >
      {children}
    </Chip>
  );
}
