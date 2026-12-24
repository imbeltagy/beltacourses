import { LocaleSwitcher } from "@repo/frontend/components/locale-switcher";
import { Logo } from "@repo/frontend/components/logo";
import { Link } from "@repo/frontend/i18n/navigation";
import { imgUrl } from "@repo/frontend/utils/img-url";
import { GuestLinks } from "./components/guest-links";
import { SignedInMenu } from "./components/signed-in-menu";

export function AppHeader({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <header className="flex h-16 items-center justify-between gap-2 border-b px-4 sm:px-6">
      <Link href="/" className="shrink-0">
        <Logo className="w-42 max-sm:hidden" />
        <Logo
          src={imgUrl("/assets/logo/logo-sm.png")}
          width={37}
          height={37}
          className="w-9 sm:hidden"
        />
      </Link>

      <div className="flex items-center gap-2 max-sm:gap-1">
        <LocaleSwitcher className="max-sm:px-1.5" />
        {isSignedIn ? <SignedInMenu /> : <GuestLinks />}
      </div>
    </header>
  );
}
