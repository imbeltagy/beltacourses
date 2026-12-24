type PurchaseRef = {
  purchase_id: string;
  user_id: string;
  course_id: string;
};

/** Every event and what it carries: ids, never whole rows. */
export type EventPayloads = {
  /** Something saved now uses the files. `sole_use`: it is the one place that does. */
  'files.linked': { file_ids: string[]; sole_use?: boolean };
  /** Nothing saved uses the files any more. */
  'files.released': { file_ids: string[] };
  'user.deleted': { user_id: string };
  'purchase.completed': PurchaseRef;
  'purchase.refunded': PurchaseRef;
};

export type EventName = keyof EventPayloads;

export type AppEvent = {
  [N in EventName]: { name: N; payload: EventPayloads[N] };
}[EventName];

/** Must accept the same event twice, and events in any order. */
export type EventHandler<N extends EventName> = (
  payload: EventPayloads[N],
  occurredAt: Date,
) => Promise<void>;
