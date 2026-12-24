import type { Paginated } from "../../types/api/common";

export const toNextPage = ({ meta }: Paginated<unknown>) =>
  meta.page * meta.limit < meta.total ? meta.page + 1 : undefined;

/** A list that grows while it is read can repeat a row across two pages. */
export const uniqueById = <T extends { id: string }>(rows: T[]) => [
  ...new Map(rows.map((row) => [row.id, row])).values(),
];
