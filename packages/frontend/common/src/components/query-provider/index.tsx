"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * Gives client components a react-query cache. One `QueryClient` per mounted
 * tree (created in state, so it is not shared between requests on the server).
 * No retries and no refetch on window focus: a failed request surfaces its
 * error right away, and data changes only when a query key is invalidated.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
