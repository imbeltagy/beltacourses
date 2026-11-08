"use client";

import { useState, type ReactNode } from "react";
import { useAuthStore } from "@repo/frontend/utils/auth-store";

export function AuthStoreHydrator({
  accessToken,
  children,
}: {
  accessToken: string | undefined;
  children: ReactNode;
}) {
  useState(() => {
    useAuthStore.setState({ accessToken });
  });

  return children;
}
