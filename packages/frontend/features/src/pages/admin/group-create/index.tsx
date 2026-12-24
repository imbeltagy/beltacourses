import { getTranslations } from "next-intl/server";
import { PageWrapper } from "../../../components/page-wrapper";
import { CreateGroupForm } from "./components/create-group-form";

export default async function CreateGroupPage() {
  const t = await getTranslations("admin.groups.create");

  return (
    <PageWrapper title={t("title")} description={t("description")}>
      <CreateGroupForm />
    </PageWrapper>
  );
}
