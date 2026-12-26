import { LocaleSwitcher } from "@repo/frontend/components/locale-switcher";
import { Logo } from "@repo/frontend/components/logo";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-brand flex min-h-svh w-full flex-col items-center px-4 py-8 [--focus:var(--highlight)] sm:py-12">
      <div className="my-auto flex w-full max-w-md flex-col items-center gap-6 sm:gap-8">
        <Logo tone="brand" />
        <main className="bg-card flex w-full justify-center rounded-3xl p-6 [--focus:var(--ring)] sm:p-10">
          {children}
        </main>
        <LocaleSwitcher className="text-brand-foreground hover:bg-brand-foreground/10 data-[pressed=true]:bg-brand-foreground/10" />
      </div>
    </div>
  );
}
