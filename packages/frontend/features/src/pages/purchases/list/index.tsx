import { getTranslations } from "next-intl/server";
import {
  parseListState,
  toOneOf,
  toUuid,
  type SearchParams,
} from "../../../utils/list-query";
import { PURCHASE_STATUSES } from "../../../types/api/purchases";
import { PurchasesContent } from "./components/purchases-content";

export async function generateMetadata() {
  const t = await getTranslations("metadata.purchases");

  return { title: t("title"), description: t("description") };
}

export default async function PurchasesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  return (
    <PurchasesContent
      query={{
        ...parseListState(params),
        status: toOneOf(PURCHASE_STATUSES, params.status),
      }}
      openId={toUuid(params.purchase)}
    />
  );
}
