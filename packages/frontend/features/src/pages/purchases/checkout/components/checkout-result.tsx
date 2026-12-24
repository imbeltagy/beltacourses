import { CircleAlert, type LucideIcon } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { AuthCard } from "../../../../components/auth-card";
import { IconBox } from "../../../../components/icon-box";

export function CheckoutResult({
  icon: Icon = CircleAlert,
  title,
  body,
  href,
  action,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  body: string;
  href: string;
  action: string;
  /** A better way on, above the link, which then steps back. */
  children?: React.ReactNode;
}) {
  return (
    <div className="flex justify-center py-6" role="status">
      <AuthCard
        icon={
          <IconBox>
            <Icon className="text-primary size-6" />
          </IconBox>
        }
        title={title}
        subtitle={body}
      >
        {children}
        <Link
          href={href}
          className={buttonVariants({
            variant: children ? "outline" : "primary",
            fullWidth: true,
          })}
        >
          {action}
        </Link>
      </AuthCard>
    </div>
  );
}
