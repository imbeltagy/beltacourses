import { getTranslations } from "next-intl/server";
import { PageWrapper } from "../../../components/page-wrapper";
import { TableCard } from "../../../components/table-card";
import { TableSearch } from "../../../components/table-search";
import { parseListState, type SearchParams } from "../../../utils/list-query";
import { GroupsList } from "./components/groups-list";
import { NewGroupButton } from "./components/new-group-button";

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
      action={<NewGroupButton />}
    >
      <TableCard
        filters={
          <TableSearch
            placeholder={t("searchPlaceholder")}
            label={t("searchLabel")}
          />
        }
      >
        <GroupsList {...parseListState(params)} />
      </TableCard>
    </PageWrapper>
  );
}
