import { FieldValues, FormProvider, UseFormReturn } from "react-hook-form";
import { FormError } from "./form-error";

export function Form<TFieldValues extends FieldValues = FieldValues>({
  children,
  onSubmit,
  methods,
  ...props
}: {
  methods: UseFormReturn<TFieldValues>;
} & React.ComponentProps<"form">) {
  return (
    <FormProvider {...methods}>
      {/* `noValidate`: the browser's own check would block the submit before the schema can show its message. */}
      <form noValidate onSubmit={onSubmit} {...props}>
        <FormError control={methods.control} />
        {children}
      </form>
    </FormProvider>
  );
}
