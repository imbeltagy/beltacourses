"use client";

import { useLocale } from "next-intl";
import { ThemeProvider } from "next-themes";

import { I18nProvider } from "../../ui";
import { Toaster } from "../../ui/toaster";

export function AppTheme({ children }: { children: React.ReactNode }) {
  const locale = useLocale();

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      {/* Tells React Aria the locale, so popovers and menus open toward the right side in RTL. */}
      <I18nProvider locale={locale}>
        {children}
        {/* The corner is logical (top end), so it mirrors with the page on its own. */}
        <Toaster />
      </I18nProvider>
    </ThemeProvider>
  );
}
