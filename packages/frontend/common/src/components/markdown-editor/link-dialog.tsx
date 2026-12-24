import { useTranslations } from "next-intl";
import {
  cancelLinkEdit$,
  linkDialogState$,
  removeLink$,
  updateLink$,
  useCellValue,
  usePublisher,
  type EditLinkDialog,
} from "@mdxeditor/editor";
import { Button } from "../../ui";
import { FormInput } from "../form/form-input";
import { FieldDialog } from "./field-dialog";
import { normalizeLink } from "./normalize-link";

export function LinkDialog() {
  const state = useCellValue(linkDialogState$);

  return <>{state.type === "edit" && <LinkFields state={state} />}</>;
}

function LinkFields({ state }: { state: EditLinkDialog }) {
  const t = useTranslations("markdownEditor.link");
  const updateLink = usePublisher(updateLink$);
  const cancelEdit = usePublisher(cancelLinkEdit$);
  const removeLink = usePublisher(removeLink$);

  const isNew = state.initialUrl === "";

  return (
    <FieldDialog
      title={isNew ? t("add") : t("edit")}
      initialValues={{ url: state.url, text: state.text }}
      canSave={({ url }) => normalizeLink(url) !== null}
      onSave={({ url, text }) =>
        updateLink({
          url: normalizeLink(url) ?? undefined,
          text,
          title: state.title,
        })
      }
      onClose={() => cancelEdit()}
      extraAction={
        !isNew && (
          <Button
            variant="danger-soft"
            className="me-auto"
            onPress={() => {
              cancelEdit();
              removeLink();
            }}
          >
            {t("remove")}
          </Button>
        )
      }
    >
      {(values, setValue) => (
        <>
          <FormInput
            label={t("url")}
            value={values.url}
            onChange={(url) => setValue("url", url)}
            placeholder="https://"
            inputMode="url"
            dir="ltr"
          />
          {state.withAnchorText && (
            <FormInput
              label={t("text")}
              value={values.text}
              onChange={(text) => setValue("text", text)}
              dir="auto"
            />
          )}
        </>
      )}
    </FieldDialog>
  );
}
