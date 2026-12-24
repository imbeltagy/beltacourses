import { Link } from "@repo/frontend/i18n/navigation";

export function AuthSwitchLink({
  question,
  label,
  href,
}: {
  question: string;
  label: string;
  href: string;
}) {
  return (
    <p className="text-muted text-center text-sm">
      {question}{" "}
      <Link href={href} className="text-primary font-medium hover:underline">
        {label}
      </Link>
    </p>
  );
}
