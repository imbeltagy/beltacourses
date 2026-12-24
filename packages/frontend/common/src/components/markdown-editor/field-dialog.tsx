import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Modal } from "../../ui";

/**
 * A small dialog with text fields. It is not a `<form>`: React would pass its submit to the form around the editor.
 */
export function FieldDialog<Values extends Record<string, string>>({
  title,
  initialValues,
  canSave = () => true,
  onSave,
  onClose,
  extraAction,
  children,
}: {
  title: string;
  initialValues: Values;
  canSave?: (values: Values) => boolean;
  onSave: (values: Values) => void;
  onClose: () => void;
  extraAction?: React.ReactNode;
  children: (
    values: Values,
    setValue: (name: keyof Values, value: string) => void,
  ) => React.ReactNode;
}) {
  const t = useTranslations("markdownEditor");
  const tCommon = useTranslations("common");
  const [values, setValues] = useState(initialValues);

  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.querySelector("input")?.focus();
  }, []);

  function save() {
    if (canSave(values)) onSave(values);
  }

  return (
    <Modal.Backdrop
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Modal.Container placement="center" size="md">
        <Modal.Dialog>
          <Modal.CloseTrigger aria-label={tCommon("close")} />
          <Modal.Header className="pe-10">
            <Modal.Heading className="text-lg font-semibold">
              {title}
            </Modal.Heading>
          </Modal.Header>
          <Modal.Body
            ref={bodyRef}
            className="flex flex-col gap-4 p-1"
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) {
                return;
              }
              event.preventDefault();
              save();
            }}
          >
            {children(values, (name, value) =>
              setValues((current) => ({ ...current, [name]: value })),
            )}
          </Modal.Body>
          <Modal.Footer>
            {extraAction}
            <Button variant="tertiary" onPress={onClose}>
              {tCommon("cancel")}
            </Button>
            <Button onPress={save} isDisabled={!canSave(values)}>
              {t("save")}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
