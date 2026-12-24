"use client";

import { useTranslations } from "next-intl";
import {
  BookOpen,
  Building2,
  ChevronRight,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";
import { Link } from "@repo/frontend/i18n/navigation";
import { IconBox } from "../../../../components/icon-box";
import { withQuery } from "../../../../utils/with-query";
import { SIGN_UP_ROLES, type SignUpRole } from "../constants";
import { RegisterCard } from "./register-card";

const ROLE_ICONS: Record<SignUpRole, LucideIcon> = {
  student: GraduationCap,
  teacher: BookOpen,
  academy: Building2,
};

export function RoleChoice({ redirectTo }: { redirectTo: string | undefined }) {
  const t = useTranslations("auth.register");

  return (
    <RegisterCard
      title={t("title")}
      subtitle={t("chooseSubtitle")}
      redirectTo={redirectTo}
    >
      <ul className="flex flex-col gap-3">
        {SIGN_UP_ROLES.map((role) => (
          <li key={role}>
            <RoleLink role={role} redirectTo={redirectTo} />
          </li>
        ))}
      </ul>
    </RegisterCard>
  );
}

function RoleLink({
  role,
  redirectTo,
}: {
  role: SignUpRole;
  redirectTo: string | undefined;
}) {
  const t = useTranslations("auth.register.roles");
  const Icon = ROLE_ICONS[role];

  return (
    <Link
      href={withQuery("/register", { role, redirect_to: redirectTo })}
      className="hover:bg-default focus-visible:ring-focus flex items-center gap-4 rounded-xl border p-4 transition-colors outline-none focus-visible:ring-2"
    >
      <IconBox>
        <Icon className="text-primary size-6" />
      </IconBox>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
        <span className="font-semibold">{t(`${role}.title`)}</span>
        <span className="text-muted">{t(`${role}.description`)}</span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="size-4 shrink-0 rtl:rotate-180"
      />
    </Link>
  );
}
