/** One bordered card around the filters, the table and the pagination of a list. */
export function TableCard({
  filters,
  children,
}: {
  filters?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="table-card bg-card overflow-clip rounded-2xl border [&>.alert]:m-4 [&>.alert]:w-auto [&>.skeleton]:rounded-none">
      {filters && (
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:flex-wrap sm:items-center">
          {filters}
        </div>
      )}
      {children}
    </div>
  );
}
