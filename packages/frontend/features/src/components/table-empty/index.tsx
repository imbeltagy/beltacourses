export function TableEmpty({ message }: { message: string }) {
  return (
    <div className="text-muted bg-card rounded-2xl border p-10 text-center text-sm in-[.table-card]:rounded-none in-[.table-card]:border-0">
      {message}
    </div>
  );
}
