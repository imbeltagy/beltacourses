import type { ReactNode } from "react";
import { EmailNotConfirmedAlert } from "../../components/email-not-confirmed-alert";
import { hasSessionCookie } from "../../utils/has-session-cookie";
import { AppHeader } from "../app-header";
import { EmailConfirmationGate } from "../email-confirmation-gate";

/** The client app's shell. Guests may see it too, so a page that needs a login adds `AuthGuard`. */
export async function MainLayout({ children }: { children: ReactNode }) {
  if (!(await hasSessionCookie())) {
    return (
      <>
        <AppHeader isSignedIn={false} />
        {children}
      </>
    );
  }

  return (
    <EmailConfirmationGate>
      <AppHeader isSignedIn />
      <EmailNotConfirmedAlert />
      {children}
    </EmailConfirmationGate>
  );
}
