import { cn } from "@repo/frontend/utils";
import { Link } from "@repo/frontend/i18n/navigation";

export function HeaderNavLink({
  href,
  isActive,
  children,
}: {
  href: string;
  isActive: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "text-sm font-medium whitespace-nowrap max-sm:text-xs",
        isActive ? "text-accent" : "hover:text-accent",
      )}
    >
      {children}
    </Link>
  );
}
