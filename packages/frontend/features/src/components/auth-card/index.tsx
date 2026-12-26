import { Card } from "@repo/frontend/ui";

export function AuthCard({
  icon,
  title,
  subtitle,
  children,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <Card variant="transparent" className="w-[400px] max-w-full gap-6 p-0">
      {icon && <div className="self-center">{icon}</div>}

      <Card.Header className="items-center gap-1 p-0 text-center">
        <h1 className="mb-0 text-2xl font-bold text-balance wrap-anywhere md:text-4xl">
          {title}
        </h1>
        <p className="text-muted max-w-full wrap-anywhere">{subtitle}</p>
      </Card.Header>

      {children}
    </Card>
  );
}
