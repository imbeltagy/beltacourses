"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { Button, Input } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { guardLeave } from "@repo/frontend/utils/leave-guard";
import { cn } from "@repo/frontend/utils";
import { SEARCH_DEBOUNCE_MS } from "../../../configs/search";
import { useDebouncedValue } from "../../../hooks/use-debounced-value";
import { SEARCH_MAX_LENGTH, searchPath } from "../../../utils/search-query";
import { useSuggestions } from "../hooks/use-suggestions";
import { SearchPanel } from "./search-panel";

/**
 * A combobox: the focus stays in the input, and the arrow keys move through the
 * results in the panel under it.
 */
export function SearchBox({
  initialText,
  emptyHref,
}: {
  initialText: string;
  /** Where Enter on an empty box goes, on a page that shows a text search. */
  emptyHref: string | undefined;
}) {
  const t = useTranslations("search");
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [isOpen, setIsOpen] = useState(false);
  /** Small screens show only an icon until it is pressed. */
  const [isShown, setIsShown] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const query = text.trim();
  const debounced = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const suggestions = useSuggestions(debounced);
  const isPanelOpen = isOpen && !!query;
  const isLoading = debounced !== query || suggestions.isPending;
  // Only what the panel shows can be picked.
  const results = isLoading
    ? []
    : suggestions.groups.flatMap((group) => group.items);
  const moreHref = searchPath({ q: query });
  // The last option is "Show more results".
  const hrefs = [...results.map((item) => item.href), moreHref];

  useEffect(() => {
    if (isShown) input.current?.focus();
  }, [isShown]);

  function close() {
    setIsOpen(false);
    setIsShown(false);
    setActive(-1);
  }

  function open(href: string) {
    close();
    input.current?.blur();
    guardLeave(() => router.push(href));
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isPanelOpen) return setIsOpen(true);

      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive(
        (current) =>
          ((current < 0 && step < 0 ? 0 : current) + step + hrefs.length) %
          hrefs.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      const picked = isPanelOpen ? hrefs[active] : undefined;
      const href = picked ?? (query ? moreHref : emptyHref);
      if (href) open(href);
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (isPanelOpen) {
        setIsOpen(false);
        setActive(-1);
      } else if (text) setText("");
      else close();
    }
  }

  const optionId = (index: number) => `${listId}-${index}`;

  return (
    <div
      className="sm:relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <Button
        isIconOnly
        variant="ghost"
        className="sm:hidden"
        aria-label={t("open")}
        aria-expanded={isShown}
        onPress={() => (isShown ? close() : setIsShown(true))}
      >
        {isShown ? <X aria-hidden /> : <Search aria-hidden />}
      </Button>

      <div
        className={cn(
          "bg-background relative z-40 sm:w-72 lg:w-80",
          "max-sm:absolute max-sm:inset-x-0 max-sm:top-16 max-sm:border-b max-sm:p-2",
          !isShown && "max-sm:hidden",
        )}
      >
        <div className="relative">
          <Search
            aria-hidden
            className="text-muted pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
          />
          <Input
            ref={input}
            role="combobox"
            aria-label={t("box")}
            aria-expanded={isPanelOpen}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              isPanelOpen && active >= 0 ? optionId(active) : undefined
            }
            autoComplete="off"
            enterKeyHint="search"
            maxLength={SEARCH_MAX_LENGTH}
            placeholder={t("placeholder")}
            className="w-full ps-9"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setIsOpen(true);
              setActive(-1);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={onKeyDown}
          />
        </div>

        <SearchPanel
          listId={listId}
          isOpen={isPanelOpen}
          suggestions={suggestions}
          isLoading={isLoading}
          active={active}
          optionId={optionId}
          moreHref={moreHref}
          onPick={open}
        />
      </div>

      {isPanelOpen && (
        <div
          aria-hidden
          className="fixed inset-x-0 top-16 bottom-0 z-30 bg-black/40"
          onPointerDown={close}
        />
      )}
    </div>
  );
}
