import { LocaleSwitcher } from "@repo/frontend/components/locale-switcher";
import { Logo } from "@repo/frontend/components/logo";
import { Link } from "@repo/frontend/i18n/navigation";
import { imgUrl } from "@repo/frontend/utils/img-url";

export function AppHeader({
  nav,
  children,
}: {
  /** The app's main links, beside the logo. */
  nav?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <header className="flex h-16 items-center justify-between gap-2 border-b px-4 sm:px-6">
      <div className="flex items-center gap-4 max-sm:gap-2">
        <Link href="/" className="shrink-0">
          <Logo className="w-42 max-sm:hidden" />
          <Logo
            src={imgUrl("/assets/logo/logo-sm.png")}
            width={37}
            height={37}
            className="w-9 sm:hidden"
          />
        </Link>
        {nav}
      </div>

      <div className="flex items-center gap-2 max-sm:gap-1">
        <LocaleSwitcher className="max-sm:px-1.5" />
        {children}
      </div>
    </header>
  );
}
