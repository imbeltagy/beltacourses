import { useEffect, useRef } from "react";
import { useFormState, type FieldValues, type Control } from "react-hook-form";
import { ErrorAlert } from "../../error-alert";

/** The form's `root` error. React Hook Form clears it on every submit. */
export function FormError<TFieldValues extends FieldValues>({
  control,
}: {
  control: Control<TFieldValues>;
}) {
  const { errors } = useFormState({ control });
  const message = errors.root?.message;

  return message ? <FormErrorAlert message={message} /> : null;
}

function FormErrorAlert({ message }: { message: string }) {
  const ref = useRef<HTMLDivElement>(null);

  // The submit button of a long form can be far below the alert.
  useEffect(() => {
    // In braces: newer browsers return a promise here, which React would call as the cleanup.
    ref.current?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <div ref={ref} role="alert" className="scroll-mt-24">
      <ErrorAlert message={message} />
    </div>
  );
}
