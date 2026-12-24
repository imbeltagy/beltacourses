import { Controller, useFormContext } from "react-hook-form";
import { Checkbox, Label } from "../../../ui";
import { cn } from "../../../utils";

export function RHFCheckbox({
  name,
  label,
  helperText,
  disabled,
}: {
  name: string;
  label: string;
  helperText?: string;
  disabled?: boolean;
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
        <div>
          <Checkbox
            name={name}
            inputRef={ref}
            isSelected={!!value}
            onChange={onChange}
            onBlur={onBlur}
            isDisabled={disabled}
            isInvalid={!!error}
          >
            <Checkbox.Content>
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Label>{label}</Label>
            </Checkbox.Content>
          </Checkbox>

          {(error?.message || helperText) && (
            <p
              className={cn(
                "mt-1 ps-6 text-sm",
                error ? "text-danger" : "text-muted",
              )}
            >
              {error?.message || helperText}
            </p>
          )}
        </div>
      )}
    />
  );
}
