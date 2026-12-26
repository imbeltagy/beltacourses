import { Controller, useFormContext } from "react-hook-form";
import { ImageInput } from "../image-input";

/** Holds a picked `File`, the `SavedImage` it started with, or `null` when it is empty. */
export function RHFImageInput({
  name,
  label,
}: {
  name: string;
  label: string;
}) {
  const { control } = useFormContext();

  return (
    <Controller
      control={control}
      name={name}
      render={({
        field: { value, onChange, onBlur, ref },
        fieldState: { error },
      }) => (
        <ImageInput
          label={label}
          image={value}
          onSelect={onChange}
          onClear={() => onChange(null)}
          errorMessage={error?.message}
          inputRef={ref}
          onBlur={onBlur}
        />
      )}
    />
  );
}
