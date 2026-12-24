import { getTranslations } from "next-intl/server";
import { Plus } from "lucide-react";
import { buttonVariants } from "@repo/frontend/ui";
import { Link } from "@repo/frontend/i18n/navigation";
import { PageWrapper } from "../../../components/page-wrapper";
import { TableSearch } from "../../../components/table-search";
import { parseListState, type SearchParams } from "../../../utils/list-query";
import { GroupsList } from "./components/groups-list";

export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, t] = await Promise.all([
    searchParams,
    getTranslations("admin.groups"),
  ]);

  return (
    <PageWrapper
      title={t("title")}
      description={t("description")}
      action={
        <Link
          href="/groups/new"
          className={buttonVariants({ variant: "primary" })}
        >
          <Plus aria-hidden="true" />
          {t("new")}
        </Link>
      }
    >
      <div className="pb-4">
        <TableSearch
          placeholder={t("searchPlaceholder")}
          label={t("searchLabel")}
        />
      </div>

      <GroupsList {...parseListState(params)} />
    </PageWrapper>
  );
}
