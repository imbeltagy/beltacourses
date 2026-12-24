import type { AppEvent } from './events.types';

/** The events of a saved change to an avatar or a logo. */
export function imageEvents({
  linked = [],
  released = [],
}: {
  linked?: (string | undefined)[];
  released?: (string | null | undefined)[];
}): AppEvent[] {
  const added = linked.filter((id) => id !== undefined);
  const dropped = released.filter((id) => !!id) as string[];
  return [
    ...(added.length > 0
      ? [{ name: 'files.linked' as const, payload: { file_ids: added } }]
      : []),
    ...(dropped.length > 0
      ? [{ name: 'files.released' as const, payload: { file_ids: dropped } }]
      : []),
  ];
}
