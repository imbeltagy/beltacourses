import Image from "next/image";
import { useTranslations } from "next-intl";

import { imgUrl } from "@repo/frontend/utils/img-url";
import { AuthPanel } from "../../components/auth-panel";

export function AuthLayout({
  children,
  image,
}: {
  children: React.ReactNode;
  image?: string;
}) {
  const t = useTranslations("common");

  return (
    <div className="flex min-h-[100svh] w-full">
      <AuthPanel>{children}</AuthPanel>

      <div className="bg-primary/15 flex w-full grow-1 items-center justify-center p-2 max-md:hidden">
        <Image
          width={500}
          height={500}
          src={image ?? imgUrl("/assets/images/auth/login.svg")}
          alt={t("authImageAlt")}
          className="mt-[150px] max-h-full max-w-full object-cover"
        />
      </div>
    </div>
  );
}
