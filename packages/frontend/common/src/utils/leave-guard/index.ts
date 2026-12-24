/**
 * A page with unsaved changes registers a guard. Code that navigates without a link, such as a menu item, goes
 * through `guardLeave`, so the page can ask first.
 */
type LeaveGuard = (proceed: () => void) => void;

let current: LeaveGuard | undefined;

export function guardLeave(proceed: () => void) {
  if (current) current(proceed);
  else proceed();
}

export function setLeaveGuard(guard: LeaveGuard) {
  current = guard;

  return () => {
    if (current === guard) current = undefined;
  };
}
