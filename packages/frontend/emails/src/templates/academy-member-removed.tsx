import { Layout } from "../components/layout.tsx";
import { Note, Paragraph, Title } from "../components/parts.tsx";
import { type EmailProps } from "../i18n.ts";

export default function AcademyMemberRemoved(
  props: EmailProps & { logoUrl: string },
) {
  const { t, common } = props;
  return (
    <Layout {...props}>
      <Title>{t("title")}</Title>
      <Paragraph>{common("greeting")}</Paragraph>
      <Paragraph>{t("intro")}</Paragraph>
      <Note>{t("rejoin")}</Note>
    </Layout>
  );
}
