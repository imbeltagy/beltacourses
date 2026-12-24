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
    <Card className="w-[400px] max-w-full gap-6 border-none p-0 shadow-none">
      {icon}

      <Card.Header className="gap-1 p-0">
        <h1 className="mb-0 text-2xl font-bold wrap-anywhere md:text-4xl">
          {title}
        </h1>
        <p className="text-muted max-w-full wrap-anywhere">{subtitle}</p>
      </Card.Header>

      {children}
    </Card>
  );
}
