export type Column<TRow> = {
  id: string;
  title: string;
  /** Read out only, such as for a column of buttons. */
  isTitleHidden?: boolean;
  className?: string;
  render: (row: TRow) => React.ReactNode;
};
