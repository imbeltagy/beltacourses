import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../query-keys";

/** Someone else may have used this tab before, so nothing they loaded is kept. */
export function startSession(queryClient: QueryClient) {
  queryClient.removeQueries({ type: "inactive" });
  void queryClient.invalidateQueries({ queryKey: queryKeys.users.current() });
}
