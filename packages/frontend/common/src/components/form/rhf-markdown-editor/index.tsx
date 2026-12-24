import { Controller, useFormContext } from "react-hook-form";
import {
  MarkdownEditor,
  type MarkdownEditorProps,
} from "../../markdown-editor";

export function RHFMarkdownEditor({
  name,
  ...props
}: { name: string } & Omit<
  MarkdownEditorProps,
  "value" | "onChange" | "onBlur" | "errorMessage" | "ref"
>) {
  const { control } = useFormContext();

  return (
    <Controller
      control={control}
      name={name}
      render={({
        field: { value, onChange, onBlur, ref },
        fieldState: { error },
      }) => (
        <MarkdownEditor
          {...props}
          ref={ref}
          value={value ?? ""}
          onChange={onChange}
          onBlur={onBlur}
          errorMessage={error?.message}
        />
      )}
    />
  );
}
