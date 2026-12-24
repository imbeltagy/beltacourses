import type { UserDetails } from "../types/api/users";

/** A teacher writes their own courses; any member of an academy writes for it. */
export const canWriteCourses = ({
  role,
  academies,
}: Pick<UserDetails, "role" | "academies">) =>
  role === "teacher" || !!academies?.length;
