import { Controller, useFormContext } from "react-hook-form";
import { Select } from "../../../ui";

export function RHFSelect({
  name,
  label,
  options,
  placeholder,
  helperText,
  disabled,
  className,
}: {
  name: string;
  label?: string;
  /** Values must be non-empty: `""` is how the form says "no selection". */
  options: { value: string; label: string }[];
  placeholder?: string;
  helperText?: string;
  disabled?: boolean;
  className?: string;
}) {
  const { control } = useFormContext();

  return (
    <Controller
      control={control}
      name={name}
      render={({
        field: { value, onChange, onBlur, ref },
        fieldState: { error },
      }) => {
        const errorMessage = error?.message;

        return (
          <Select
            ref={ref}
            name={name}
            className={className}
            label={label}
            placeholder={placeholder}
            options={options}
            identifier={(option) => option.value}
            value={options.find((option) => option.value === value) ?? null}
            onSelect={(option) => onChange(option.value)}
            onBlur={onBlur}
            renderListItem={(option) => option.label}
            renderLabel={(option) => option.label}
            isDisabled={disabled}
            isInvalid={!!error}
            errorMessage={errorMessage}
            description={helperText}
          />
        );
      }}
    />
  );
}
