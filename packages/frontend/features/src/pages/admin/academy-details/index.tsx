import { parseAcademyTabsQuery } from "../../../components/academy-tabs/parse-academy-tabs-query";
import type { SearchParams } from "../../../utils/list-query";
import { AcademyDetailsContent } from "./components/academy-details-content";

export default async function AdminAcademyDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);

  return <AcademyDetailsContent id={id} query={parseAcademyTabsQuery(query)} />;
}
