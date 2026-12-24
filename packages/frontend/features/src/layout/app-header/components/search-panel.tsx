"use client";

import { useTranslations } from "next-intl";
import { BookOpen } from "lucide-react";
import Image from "next/image";
import { Avatar, Spinner } from "@repo/frontend/ui";
import { cn } from "@repo/frontend/utils";
import { initials } from "../../../utils/initials";
import type { Suggestion, Suggestions } from "../hooks/use-suggestions";

export function SearchPanel({
  listId,
  isOpen,
  suggestions: { groups, isPending, error },
  isStale,
  active,
  optionId,
  moreHref,
  onPick,
}: {
  listId: string;
  isOpen: boolean;
  suggestions: Suggestions;
  /** The results are still those of an earlier text. */
  isStale: boolean;
  active: number;
  optionId: (index: number) => string;
  moreHref: string;
  onPick: (href: string) => void;
}) {
  const t = useTranslations("search");
  const tErrors = useTranslations("errors");
  const isLoading = isStale || isPending;
  const count = groups.reduce((sum, group) => sum + group.items.length, 0);
  const status = isLoading
    ? t("searching")
    : error
      ? tErrors("fallback.search")
      : count === 0
        ? t("noMatch")
        : t("resultCount", { count });
  let index = 0;

  return (
    <div
      // A press on the panel must not take the focus from the input.
      onPointerDown={(event) => event.preventDefault()}
      className={cn(
        "bg-overlay absolute inset-x-0 top-full z-40 mt-2 max-h-[70svh] overflow-y-auto rounded-2xl border p-2 shadow-lg",
        "sm:start-auto sm:end-0 sm:w-96",
        !isOpen && "hidden",
      )}
    >
      <p
        role="status"
        className={cn(
          "text-muted flex items-center justify-center gap-2 p-3 text-sm",
          !isLoading && !error && count > 0 && "sr-only",
        )}
      >
        {isLoading && <Spinner size="sm" />}
        {status}
      </p>

      <div id={listId} role="listbox" aria-label={t("results")}>
        {isOpen &&
          !isLoading &&
          groups.map((group) => (
            <div key={group.type} role="group" aria-label={t(group.type)}>
              <p aria-hidden className="text-muted px-2 pt-2 pb-1 text-xs">
                {t(group.type)}
              </p>
              {group.items.map((item) => {
                const position = index++;

                return (
                  <Option
                    key={item.href}
                    id={optionId(position)}
                    isActive={active === position}
                    onPick={() => onPick(item.href)}
                  >
                    <SuggestionRow item={item} />
                  </Option>
                );
              })}
            </div>
          ))}
        <Option
          id={optionId(isLoading ? 0 : count)}
          isActive={active === (isLoading ? 0 : count)}
          onPick={() => onPick(moreHref)}
          className="mt-2 justify-center rounded-full border font-medium"
        >
          {t("showMore")}
        </Option>
      </div>
    </div>
  );
}

function Option({
  id,
  isActive,
  onPick,
  className,
  children,
}: {
  id: string;
  isActive: boolean;
  onPick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      id={id}
      role="option"
      aria-selected={isActive}
      // The input keeps the focus and the keys.
      tabIndex={-1}
      onClick={onPick}
      onKeyDown={(event) => event.key === "Enter" && onPick()}
      className={cn(
        "hover:bg-default flex cursor-pointer items-center gap-3 rounded-lg p-2 text-sm",
        isActive && "bg-default",
        className,
      )}
    >
      {children}
    </div>
  );
}

function SuggestionRow({
  item: { name, detail, price, imageUrl, isCourse },
}: {
  item: Suggestion;
}) {
  return (
    <>
      {isCourse ? (
        imageUrl ? (
          <Image
            unoptimized
            width={44}
            height={28}
            src={imageUrl}
            alt=""
            className="h-7 w-11 shrink-0 rounded-md object-cover"
          />
        ) : (
          <BookOpen aria-hidden className="size-5 shrink-0" />
        )
      ) : (
        <Avatar className="size-8 shrink-0">
          {imageUrl && <Avatar.Image src={imageUrl} alt="" />}
          <Avatar.Fallback className="text-xs">
            {initials(name)}
          </Avatar.Fallback>
        </Avatar>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{name}</span>
        <span className="text-muted block truncate text-xs">{detail}</span>
      </span>
      {price && <span className="shrink-0 font-semibold">{price}</span>}
    </>
  );
}
