import type { ReactNode } from "react";
import { SessionProvider } from "../../components/session";
import { EmailNotConfirmedAlert } from "../../components/email-not-confirmed-alert";
import { hasSessionCookie } from "../../utils/has-session-cookie";
import { AppFooter } from "../app-footer";
import { AppHeader } from "../app-header";
import { CoursesLink } from "../app-header/components/courses-link";
import { HeaderSearch } from "../app-header/components/header-search";
import { GuestLinks } from "../app-header/components/guest-links";
import { MyCoursesLink } from "../app-header/components/my-courses-link";
import { SignedInMenu } from "../app-header/components/signed-in-menu";
import { TeachingLink } from "../app-header/components/teaching-link";
import { EmailConfirmationGate } from "../email-confirmation-gate";

/** The client app's shell. Guests may see it too, so a page that needs a login adds `AuthGuard`. */
export async function MainLayout({ children }: { children: ReactNode }) {
  if (!(await hasSessionCookie())) {
    return (
      <SessionProvider isSignedIn={false}>
        <AppHeader nav={<CoursesLink />} search={<HeaderSearch />}>
          <GuestLinks />
        </AppHeader>
        {children}
        <AppFooter />
      </SessionProvider>
    );
  }

  return (
    <EmailConfirmationGate>
      <SessionProvider isSignedIn>
        <AppHeader
          nav={
            <>
              <CoursesLink />
              <MyCoursesLink />
              <TeachingLink />
            </>
          }
          search={<HeaderSearch />}
        >
          <SignedInMenu />
        </AppHeader>
        <EmailNotConfirmedAlert />
        {children}
        <AppFooter />
      </SessionProvider>
    </EmailConfirmationGate>
  );
}
