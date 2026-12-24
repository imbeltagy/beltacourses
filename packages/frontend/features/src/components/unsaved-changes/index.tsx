"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { guardLeave, setLeaveGuard } from "@repo/frontend/utils/leave-guard";
import { ConfirmDialog } from "../confirm-dialog";
import {
  isOnGuardEntry,
  isReleasing,
  pushGuardEntry,
  releaseGuardEntry,
} from "./history-guard";

/** The URL of a link that would replace this page in this tab, or `undefined`. */
function internalTarget(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey) return;
  if (event.shiftKey || event.altKey || event.defaultPrevented) return;

  const link = (event.target as Element).closest("a[href]");
  if (!(link instanceof HTMLAnchorElement)) return;
  if (link.target || link.hasAttribute("download")) return;
  // A link in a text that is being written is not followed.
  if (link.closest("[contenteditable=true]")) return;

  const url = new URL(link.href);
  const samePage =
    url.pathname === window.location.pathname &&
    url.search === window.location.search;
  if (url.origin !== window.location.origin || samePage) return;

  return `${url.pathname}${url.search}${url.hash}`;
}

/** Asks before the person loses unsaved changes: links, "back", reload, and anything that uses `guardLeave`. */
export function UnsavedChanges({
  isDirty,
  description,
}: {
  isDirty: boolean;
  description: string;
}) {
  const t = useTranslations("courses.leave");
  const router = useRouter();
  const [pending, setPending] = useState<{ proceed: () => void }>();
  const isDirtyRef = useRef(isDirty);
  const guardedUrlRef = useRef<string>(undefined);

  useEffect(() => {
    isDirtyRef.current = isDirty;
    if (!isDirty) return;

    pushGuardEntry();
    guardedUrlRef.current = window.location.href;

    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  useEffect(
    () =>
      setLeaveGuard((proceed) => {
        if (isDirtyRef.current) setPending({ proceed });
        else releaseGuardEntry(proceed);
      }),
    [],
  );

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!isDirtyRef.current && !isOnGuardEntry()) return;

      const target = internalTarget(event);
      if (!target) return;

      event.preventDefault();
      event.stopPropagation();
      guardLeave(() => router.push(target));
    }

    function onPopState() {
      const steppedOffCopy =
        !isReleasing() &&
        !isOnGuardEntry() &&
        window.location.href === guardedUrlRef.current;
      if (!steppedOffCopy) return;

      guardedUrlRef.current = undefined;
      if (!isDirtyRef.current) {
        window.history.back();
        return;
      }

      pushGuardEntry();
      guardedUrlRef.current = window.location.href;
      setPending({
        proceed: () => {
          guardedUrlRef.current = undefined;
          releaseGuardEntry(() => window.history.back());
        },
      });
    }

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, [router]);

  return (
    <ConfirmDialog
      title={t("title")}
      description={description}
      confirmLabel={t("leave")}
      cancelLabel={t("stay")}
      isOpen={!!pending}
      isPending={false}
      onClose={() => setPending(undefined)}
      onConfirm={() => {
        if (!pending) return;
        const { proceed } = pending;
        setPending(undefined);
        // Nothing is asked again on the way out.
        isDirtyRef.current = false;
        releaseGuardEntry(proceed);
      }}
    />
  );
}
