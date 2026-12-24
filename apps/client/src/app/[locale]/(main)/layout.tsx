import { notFound } from "next/navigation";
import { isLocale } from "@repo/frontend/i18n/routing";
import { EmailNotConfirmedAlert } from "@repo/frontend-features/components/email-not-confirmed-alert";
import { AppHeader } from "@repo/frontend-features/layout/app-header";
import { AuthGuard } from "@repo/frontend-features/layout/auth-guard";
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
        <AppHeader />
        <EmailNotConfirmedAlert />
        {children}
      </EmailConfirmationGate>
    </AuthGuard>
  );
}
