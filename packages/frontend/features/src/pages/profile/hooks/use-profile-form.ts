"use client";

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useTranslations } from "next-intl";
import type { User } from "../../../types/api/users";
import { toProfileInputs } from "../../../utils/profile-form";
import { buildProfileSchema, type ProfileFormInputs } from "./profile-schema";

export function useProfileForm(user: User) {
  const t = useTranslations("validation");

  return useForm<ProfileFormInputs>({
    resolver: yupResolver(buildProfileSchema(t)),
    defaultValues: toProfileInputs(user),
  });
}
