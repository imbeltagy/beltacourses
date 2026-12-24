import { notFound } from "next/navigation";
import { isLocale } from "@repo/frontend/i18n/routing";
import { AuthGuard } from "@repo/frontend-features/layout/auth-guard";
import { DashboardLayout } from "@repo/frontend-features/layout/dashboard-layout";
import { EmailConfirmationGate } from "@repo/frontend-features/layout/email-confirmation-gate";

export default async function Layout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <AuthGuard locale={locale}>
      <EmailConfirmationGate>
        <DashboardLayout>{children}</DashboardLayout>
      </EmailConfirmationGate>
    </AuthGuard>
  );
}
