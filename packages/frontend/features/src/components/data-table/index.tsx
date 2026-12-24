"use client";

import { Table } from "@repo/frontend/ui";
import type { Column } from "./types";

export function DataTable<TRow extends { id: string }>({
  label,
  columns,
  rows,
  emptyState,
}: {
  label: string;
  /** The first one names the row. */
  columns: Column<TRow>[];
  rows: TRow[];
  /** Shown below the header when there are no rows. */
  emptyState: React.ReactNode;
}) {
  return (
    <Table>
      <Table.ScrollContainer>
        <Table.Content aria-label={label}>
          <Table.Header>
            {columns.map(({ id, title, isTitleHidden }, index) => (
              <Table.Column key={id} id={id} isRowHeader={index === 0}>
                {isTitleHidden ? (
                  <span className="sr-only">{title}</span>
                ) : (
                  title
                )}
              </Table.Column>
            ))}
          </Table.Header>
          <Table.Body
            renderEmptyState={() => (
              <div className="text-muted p-10 text-center text-sm">
                {emptyState}
              </div>
            )}
          >
            {rows.map((row) => (
              <Table.Row key={row.id} id={row.id}>
                {columns.map(({ id, render, className }) => (
                  <Table.Cell key={id} className={className}>
                    {render(row)}
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
