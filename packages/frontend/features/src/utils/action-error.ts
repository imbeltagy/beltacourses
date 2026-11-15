import type { DataResult } from "../types/action";

/**
 * Thrown by query functions so react-query sees a failed request. `code` is the
 * action's `error` value, ready for `localizeError`.
 */
export class ActionError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = "ActionError";
  }
}

/** Query functions: return the data, or throw an `ActionError` with the code. */
export async function unwrap<T>(result: Promise<DataResult<T>>): Promise<T> {
  const resolved = await result;

  if (!resolved.success) throw new ActionError(resolved.error);

  return resolved.data;
}

/** The action error code of a failed query, or `undefined` when it did not fail. */
export function errorCode(error: unknown): string | undefined {
  if (!error) return undefined;

  return error instanceof ActionError ? error.code : "UNKNOWN";
}
