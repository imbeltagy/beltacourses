"use client";

import type { Academy } from "../../../types/api/academies";
import { AcademyDetailsCard } from "./academy-details-card";
import { AcademyEditForm } from "./academy-edit-form";

export function DetailsTab({
  academy,
  canEdit,
}: {
  academy: Academy;
  canEdit: boolean;
}) {
  if (!canEdit) return <AcademyDetailsCard academy={academy} />;

  // Keyed by `updated_at` so a save remounts the form on the new values.
  return <AcademyEditForm key={academy.updated_at} academy={academy} />;
}
