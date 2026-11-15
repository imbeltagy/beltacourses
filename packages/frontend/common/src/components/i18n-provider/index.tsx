import { NextIntlClientProvider } from "next-intl";

/**
 * Hands the current locale's messages to client components.
 *
 * Server component: `NextIntlClientProvider` inherits locale and messages from
 * the request config, so nothing is passed in. Direction for popovers and menus
 * comes from the HeroUI `I18nProvider` in `AppTheme`.
 */
export function I18nProvider({ children }: { children: React.ReactNode }) {
  return <NextIntlClientProvider>{children}</NextIntlClientProvider>;
}
