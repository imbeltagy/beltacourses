"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { Button } from "@repo/frontend/ui";
import { usePathname } from "@repo/frontend/i18n/navigation";
import { cn } from "@repo/frontend/utils";
import { SearchBox } from "../../../components/search-box";
import { parseSearchState, searchPath } from "../../../utils/search-query";

/** A new page closes the panel and, on the search page, shows its text. */
export function HeaderSearch() {
  const pathname = usePathname();
  const params = useSearchParams();
  const state =
    pathname === "/search"
      ? parseSearchState(Object.fromEntries(params))
      : undefined;
  const shown = state?.q ?? "";

  return (
    <CollapsibleSearch
      key={`${pathname} ${shown}`}
      initialText={shown}
      emptyHref={shown ? searchPath({ ...state, q: "" }) : undefined}
    />
  );
}

/** Below `lg` only an icon shows until it is pressed. */
function CollapsibleSearch(props: {
  initialText: string;
  emptyHref: string | undefined;
}) {
  const t = useTranslations("search");
  const [isShown, setIsShown] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const close = () => setIsShown(false);

  useEffect(() => {
    if (isShown) container.current?.querySelector("input")?.focus();
  }, [isShown]);

  return (
    <div
      ref={container}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <Button
        isIconOnly
        variant="ghost"
        className="lg:hidden"
        aria-label={t("open")}
        aria-expanded={isShown}
        onPress={() => setIsShown(!isShown)}
      >
        {isShown ? <X aria-hidden /> : <Search aria-hidden />}
      </Button>
      <SearchBox
        {...props}
        onClose={close}
        className={cn(
          "bg-background max-lg:absolute max-lg:inset-x-0 max-lg:top-full max-lg:z-40 max-lg:border-b max-lg:p-3",
          !isShown && "max-lg:hidden",
        )}
        inputClassName="bg-secondary h-11"
      />
    </div>
  );
}
