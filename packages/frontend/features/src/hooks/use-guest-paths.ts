import { useSearchParams } from "next/navigation";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { withQuery } from "../utils/with-query";

/** The login and register pages, which come back to the current page. */
export function useGuestPaths() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const query = { redirect_to: search ? `${pathname}?${search}` : pathname };

  return {
    login: withQuery("/login", query),
    register: withQuery("/register", query),
  };
}
