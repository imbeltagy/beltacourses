"use client";

import { useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { Button, Input } from "@repo/frontend/ui";
import { useRouter } from "@repo/frontend/i18n/navigation";
import { guardLeave } from "@repo/frontend/utils/leave-guard";
import { cn } from "@repo/frontend/utils";
import { SEARCH_DEBOUNCE_MS } from "../../configs/search";
import { useDebouncedValue } from "../../hooks/use-debounced-value";
import { SEARCH_MAX_LENGTH, searchPath } from "../../utils/search-query";
import { useSuggestions } from "./use-suggestions";
import { SearchPanel } from "./search-panel";

/**
 * A combobox: the focus stays in the input, and the arrow keys move through the
 * results in the panel under it.
 */
export function SearchBox({
  initialText,
  emptyHref,
  submitLabel,
  onClose,
  className,
  inputClassName,
}: {
  initialText: string;
  /** Where Enter on an empty box goes, on a page that shows a text search. */
  emptyHref: string | undefined;
  /** Shows a button with this text at the end of the box. */
  submitLabel?: string;
  /** Called on a pick, on Escape in an empty box and on a press outside. */
  onClose?: () => void;
  className?: string;
  inputClassName?: string;
}) {
  const t = useTranslations("search");
  const router = useRouter();
  const [text, setText] = useState(initialText);
  const [isOpen, setIsOpen] = useState(false);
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

  function close() {
    setIsOpen(false);
    setActive(-1);
  }

  function leave() {
    close();
    onClose?.();
  }

  function open(href: string) {
    leave();
    input.current?.blur();
    guardLeave(() => router.push(href));
  }

  function submit() {
    const href = query ? moreHref : emptyHref;
    if (href) open(href);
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
      if (picked) open(picked);
      else submit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (isPanelOpen) close();
      else if (text) setText("");
      else leave();
    }
  }

  const optionId = (index: number) => `${listId}-${index}`;

  return (
    <>
      <div
        className={cn("relative", isPanelOpen && "z-40", className)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) close();
        }}
      >
        <div className="relative">
          <Search
            aria-hidden
            className="text-muted pointer-events-none absolute start-4 top-1/2 size-4.5 -translate-y-1/2"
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
            className={cn("w-full ps-11", inputClassName)}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setIsOpen(true);
              setActive(-1);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={onKeyDown}
          />
          {submitLabel && (
            <Button
              className="absolute end-2 top-1/2 h-10 -translate-y-1/2 md:h-10"
              onPress={submit}
            >
              {submitLabel}
            </Button>
          )}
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
          className="fixed inset-x-0 top-19 bottom-0 z-30 bg-black/40"
          onPointerDown={leave}
        />
      )}
    </>
  );
}
