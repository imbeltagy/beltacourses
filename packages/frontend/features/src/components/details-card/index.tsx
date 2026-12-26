import { cn } from "@repo/frontend/utils";

/** The bordered box that holds read-only details. */
export function DetailsCard({
  title,
  className,
  children,
}: {
  title?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn("bg-card rounded-2xl border p-4 text-sm sm:p-6", className)}
    >
      {title && <h2 className="mb-4 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  );
}
