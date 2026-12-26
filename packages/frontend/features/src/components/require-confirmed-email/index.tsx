"use client";

import { Skeleton } from "@repo/frontend/ui";
import { useGetCurrentUser } from "../../api/hooks/users/get-current-user-hook";
import { ConfirmEmailFirst } from "./confirm-email-first";

/**
 * Tells an unconfirmed user how to confirm instead of showing its children.
 * When the user cannot be loaded the children show, and the API decides.
 */
export function RequireConfirmedEmail({
  area = "academies",
  children,
}: {
  /** What the text says they cannot do yet. */
  area?: "academies" | "teaching" | "learning";
  children: React.ReactNode;
}) {
  const { data: user, isPending } = useGetCurrentUser();

  if (isPending) return <Skeleton className="mx-auto h-64 w-full max-w-2xl" />;
  if (user?.confirmed === false) {
    return <ConfirmEmailFirst email={user.email} area={area} />;
  }

  return children;
}
