export function TableEmpty({ message }: { message: string }) {
  return (
    <div className="text-muted rounded-md border p-10 text-center text-sm">
      {message}
    </div>
  );
}
