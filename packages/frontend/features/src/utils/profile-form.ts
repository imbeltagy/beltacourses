import type { useTranslations } from "next-intl";
import * as yup from "yup";
import type { SavedImage } from "@repo/frontend/components/form/image-input";
import { BIO_LENGTH } from "../configs/bio";
import { NAME_LENGTH } from "../configs/name";
import type { Gender, UpdateUserInput, User } from "../types/api/users";

/** `RHFSelect` reads `""` as "no selection", so an unset gender needs a value. */
export const NO_GENDER = "none";

type T = ReturnType<typeof useTranslations<"validation">>;

/** The schema fields of a profile, for every form that edits one. */
export const buildProfileFields = (t: T) => ({
  name: yup
    .string()
    .min(NAME_LENGTH.min, t("nameMin", NAME_LENGTH))
    .max(NAME_LENGTH.max, t("nameMax", NAME_LENGTH))
    .required(t("nameRequired")),
  bio: yup.string().max(BIO_LENGTH.max, t("bioMax", BIO_LENGTH)).default(""),
  gender: yup.string().default(NO_GENDER),
  date_of_birth: yup.string().default(""),
  avatar: yup.mixed<File | SavedImage>().nullable().default(null),
});

type ProfileInputs = {
  name: string;
  bio: string;
  gender: string;
  date_of_birth: string;
  avatar: File | SavedImage | null;
};

export const toProfileInputs = (user?: User): ProfileInputs => ({
  name: user?.name ?? "",
  bio: user?.bio ?? "",
  gender: user?.gender ?? NO_GENDER,
  // The API sends an ISO timestamp; the date picker wants `YYYY-MM-DD`.
  date_of_birth: user?.date_of_birth?.slice(0, 10) ?? "",
  avatar: user?.avatar ?? null,
});

export const toProfileUpdate = ({
  name,
  bio,
  gender,
  date_of_birth,
  avatar,
}: ProfileInputs): UpdateUserInput => ({
  name,
  // `null` clears the field; an empty value must not be sent as "".
  bio: bio || null,
  gender: gender === NO_GENDER ? null : (gender as Gender),
  date_of_birth: date_of_birth || null,
  avatar,
});
