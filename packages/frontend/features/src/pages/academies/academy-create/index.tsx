import { getTranslations } from "next-intl/server";
import { PageWrapper } from "../../../components/page-wrapper";
import { RequireConfirmedEmail } from "../../../components/require-confirmed-email";
import { AcademyCreateForm } from "./components/academy-create-form";

export default async function AcademyCreatePage() {
  const t = await getTranslations("academies.create");

  return (
    <div className="bg-secondary flex flex-1 flex-col">
      <PageWrapper
        align="center"
        title={t("title")}
        description={t("description")}
      >
        <RequireConfirmedEmail>
          <AcademyCreateForm />
        </RequireConfirmedEmail>
      </PageWrapper>
    </div>
  );
}
