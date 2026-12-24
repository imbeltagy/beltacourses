import { LocaleSwitcher } from "@repo/frontend/components/locale-switcher";
import { Logo } from "@repo/frontend/components/logo";

export function AuthPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full grow-1 flex-col self-stretch px-4 py-6 lg:px-8">
      <div className="flex items-start justify-between gap-4">
        <Logo className="w-full max-w-[300px] min-w-0" />
        <LocaleSwitcher />
      </div>
      <div className="flex grow-1 items-center justify-center">{children}</div>
    </div>
  );
}
