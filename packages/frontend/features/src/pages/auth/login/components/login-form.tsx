"use client";

import { useTranslations } from "next-intl";
import { Button, Card, toast } from "@repo/frontend/ui";
import { Form } from "@repo/frontend/components/form/form-provider";
import { RHFInput } from "@repo/frontend/components/form/rhf-input";
import { ForgotPasswordLink } from "../../../../components/forgot-password-link";
import { useLoginForm } from "../hooks/use-login-form";

const FORM_ID = "login-form";

export function LoginForm({ redirectTo }: { redirectTo: string | undefined }) {
  const t = useTranslations();
  const { form, onSubmit } = useLoginForm({ redirectTo });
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
          <RHFInput name="email" label={t("common.email")} type="email" />
          <div className="flex flex-col gap-2">
            <RHFInput
              name="password"
              label={t("common.password")}
              type="password"
            />
            <ForgotPasswordLink redirectTo={redirectTo} />
          </div>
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
          {t("auth.login.submit")}
        </Button>
        <Button
          type="button"
          size="lg"
          className="w-full cursor-pointer"
          variant="outline"
          onPress={() => toast.info(t("auth.login.googleStub"))}
        >
          {t("auth.login.google")}
        </Button>
      </Card.Footer>
    </>
  );
}
