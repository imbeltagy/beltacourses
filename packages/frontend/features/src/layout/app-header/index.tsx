import { LocaleSwitcher } from "@repo/frontend/components/locale-switcher";
import { Logo, LogoMark } from "@repo/frontend/components/logo";
import { Link } from "@repo/frontend/i18n/navigation";
import { NARROW_PAGE_WIDTH } from "../../configs/page-width";

export function AppHeader({
  nav,
  search,
  children,
}: {
  /** The app's main links, beside the logo. */
  nav: React.ReactNode;
  search: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <header className="bg-background relative border-b">
      <div
        className={`mx-auto flex h-19 items-center gap-2 px-3 sm:px-6 lg:grid lg:grid-cols-[1fr_minmax(0,25rem)_1fr] lg:gap-6 ${NARROW_PAGE_WIDTH}`}
      >
        <div className="flex items-center gap-7 max-lg:gap-5 max-sm:gap-2">
          <Link href="/" className="flex shrink-0">
            <Logo className="max-md:hidden" />
            <LogoMark className="md:hidden" />
          </Link>
          {nav}
        </div>
        <div className="max-lg:ms-auto">{search}</div>
        <div className="flex items-center justify-end gap-2 max-sm:gap-1">
          <LocaleSwitcher className="max-sm:px-1.5 sm:[&_svg]:hidden max-sm:[&_.locale-name]:sr-only" />
          {children}
        </div>
      </div>
    </header>
  );
}
