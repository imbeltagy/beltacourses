"use client";

import { useTranslations } from "next-intl";
import { Button, Card } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { BackToLoginLink } from "../../../../components/back-to-login-link";
import { useForgotPasswordSubmit } from "../hooks/use-forgot-password-submit";

const FORM_ID = "forgot-password-form";

export function ForgotPasswordForm({
  redirectTo,
  onSent,
}: {
  redirectTo: string | undefined;
  onSent: () => void;
}) {
  const t = useTranslations();
  const { form, onSubmit } = useForgotPasswordSubmit({ onSent });
  const { isSubmitting } = form.formState;

  return (
    <>
      <Card.Content className="p-0">
        <Form
          onSubmit={onSubmit}
          methods={form}
          id={FORM_ID}
          className="flex flex-col gap-6"
        >
          <RHFInput
            name="email"
            label={t("common.email")}
            type="email"
            autoComplete="email"
          />
        </Form>
      </Card.Content>

      <Card.Footer className="flex-col gap-3 p-0">
        <Button
          type="submit"
          className="w-full cursor-pointer"
          form={FORM_ID}
          isPending={isSubmitting}
          size="lg"
          variant="primary"
        >
          {t("auth.forgotPassword.submit")}
        </Button>
        <BackToLoginLink redirectTo={redirectTo} />
      </Card.Footer>
    </>
  );
}
