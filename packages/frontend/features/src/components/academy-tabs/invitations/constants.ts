import type { StatusBadge } from "@repo/frontend/ui";
import type { InvitationStatus } from "../../../types/api/academies";

export const STATUS_VARIANTS: Record<
  InvitationStatus,
  React.ComponentProps<typeof StatusBadge>["variant"]
> = {
  pending: "soft-warning",
  accepted: "secondary",
  declined: "outline",
  cancelled: "soft-danger",
  expired: "outline",
};
