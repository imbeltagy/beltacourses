import { getTranslations } from "next-intl/server";
import { Plus } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { PageWrapper } from "../../../components/page-wrapper";
import { TableCard } from "../../../components/table-card";
import { TableSearch } from "../../../components/table-search";
import { ROLES } from "../../../types/api/users";
import {
  parseListState,
  toOneOf,
  toUuid,
  type SearchParams,
} from "../../../utils/list-query";
import { AcademyFilter } from "../../../components/academy-filter";
import { RoleFilter } from "./components/role-filter";
import { UsersList } from "./components/users-list";
import { ACADEMY_PARAM } from "../../../components/academy-filter/constants";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, t] = await Promise.all([
    searchParams,
    getTranslations("admin.users"),
  ]);

  const role = toOneOf(ROLES, params.role);
  const academyId = toUuid(params[ACADEMY_PARAM]);

  return (
    <PageWrapper
      title={t("title")}
      description={t("description")}
      action={
        <Link
          href="/users/new"
          className={buttonVariants({ variant: "primary" })}
        >
          <Plus aria-hidden="true" />
          {t("new")}
        </Link>
      }
    >
      <TableCard
        filters={
          <>
            <TableSearch
              placeholder={t("searchPlaceholder")}
              label={t("searchLabel")}
            />
            <RoleFilter />
            <AcademyFilter academyId={academyId} />
          </>
        }
      >
        <UsersList
          {...parseListState(params)}
          role={role}
          academyId={academyId}
        />
      </TableCard>
    </PageWrapper>
  );
}
