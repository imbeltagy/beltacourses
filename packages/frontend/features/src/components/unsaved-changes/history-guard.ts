/*
 * The browser cannot cancel "back". While there is something to lose, a copy of the current entry is pushed,
 * so "back" lands on the same page and the person can be asked first.
 */
const MARK = "leaveGuard";

let releasing = false;

/** `true` while `releaseGuardEntry` itself is stepping back. */
export const isReleasing = () => releasing;

export const isOnGuardEntry = () => window.history.state?.[MARK] === true;

export function pushGuardEntry() {
  if (isOnGuardEntry()) return;

  window.history.pushState(
    { ...window.history.state, [MARK]: true },
    "",
    window.location.href,
  );
}

/** Runs `action` after the copy is gone, so that it does not stay in the history. */
export function releaseGuardEntry(action: () => void) {
  if (!isOnGuardEntry()) {
    action();
    return;
  }

  releasing = true;
  window.addEventListener(
    "popstate",
    () => {
      releasing = false;
      setTimeout(action);
    },
    { once: true },
  );
  window.history.back();
}
