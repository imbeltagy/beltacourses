import { getTranslations } from "next-intl/server";
import { toUuid } from "../../../utils/list-query";
import { CheckoutContent } from "./components/checkout-content";

export async function generateMetadata() {
  const t = await getTranslations("metadata.checkout");

  return { title: t("title"), description: t("description") };
}

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <CheckoutContent id={toUuid(id)} />;
}
