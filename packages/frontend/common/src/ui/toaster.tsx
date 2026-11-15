"use client";

import { Toast } from "@heroui/react";
import type { ComponentProps } from "react";

/**
 * Mount once, in `AppTheme`. The corner is logical (`top end`), so it mirrors
 * with the page direction on its own: top-right in LTR, top-left in RTL.
 */
export function Toaster({
  placement = "top end",
  ...props
}: ComponentProps<typeof Toast.Provider>) {
  return <Toast.Provider placement={placement} {...props} />;
}
