"use client";

import { useFormatter, useTranslations } from "next-intl";
import { DetailField } from "../../../../components/detail-field";
import { DetailsCard } from "../../../../components/details-card";
import { DATE_FORMAT } from "../../../../configs/formats";
import type { User } from "../../../../types/api/users";

export function UserDetailsCard({ user }: { user: User }) {
  const tCommon = useTranslations("common");
  const tProfile = useTranslations("profile");
  const tGenders = useTranslations("genders");
  const format = useFormatter();

  return (
    <DetailsCard className="max-w-2xl">
      <dl className="grid gap-4 sm:grid-cols-2">
        <DetailField
          className="sm:col-span-2"
          label={tCommon("fullName")}
          value={user.name}
        />
        <DetailField
          className="sm:col-span-2"
          label={tCommon("email")}
          value={user.email}
        />
        <DetailField
          label={tProfile("gender")}
          value={tGenders(user.gender ?? "none")}
        />
        <DetailField
          label={tProfile("dateOfBirth")}
          value={
            user.date_of_birth &&
            format.dateTime(new Date(user.date_of_birth), DATE_FORMAT)
          }
        />
        <DetailField
          className="sm:col-span-2"
          label={tCommon("bio")}
          value={user.bio}
        />
      </dl>
    </DetailsCard>
  );
}
