/** One label and value of a `dl`, at the two ends of a line. */
export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-end font-medium wrap-anywhere">{children}</dd>
    </div>
  );
}
