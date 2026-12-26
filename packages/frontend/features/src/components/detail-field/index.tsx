/** One label and value of a `dl`. */
export function DetailField({
  label,
  value,
  className,
}: {
  label: string;
  value: string | null;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-1 font-medium wrap-anywhere whitespace-pre-line">
        <bdi>{value || "—"}</bdi>
      </dd>
    </div>
  );
}
