import type { AppEvent } from '../../events/events.types';

/**
 * The events of a saved change to an avatar or a logo. A linked one is used here only, so
 * nobody can use it a second time.
 */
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
      ? [
          {
            name: 'files.linked' as const,
            payload: { file_ids: added, sole_use: true },
          },
        ]
      : []),
    ...(dropped.length > 0
      ? [{ name: 'files.released' as const, payload: { file_ids: dropped } }]
      : []),
  ];
}
