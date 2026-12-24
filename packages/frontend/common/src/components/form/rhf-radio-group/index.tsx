import { Controller, useFormContext } from "react-hook-form";
import { Description, FieldError, Label, Radio, RadioGroup } from "../../../ui";
import { cn } from "../../../utils";

export function RHFRadioGroup({
  name,
  label,
  options,
  helperText,
  slotProps,
  onChange: onCustomChange,
  ...radioGroupProps
}: {
  name: string;
  label?: string;
  options: { value: string; label: string }[];
  helperText?: string;
  onChange?: (value: string) => void;
  slotProps?: {
    label?: Omit<React.ComponentProps<typeof Label>, "children">;
    helperText?: Omit<React.ComponentProps<"p">, "children">;
    radioWrapper?: React.ComponentProps<"div">;
    radioLabel?: Omit<
      React.ComponentProps<typeof Label>,
      "children" | "htmlFor"
    >;
  };
} & Omit<React.ComponentProps<"div">, "children" | "onChange">) {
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
          <RadioGroup
            {...(radioGroupProps as object)}
            ref={ref}
            name={name}
            value={value ?? ""}
            onChange={(next) => {
              onChange(next);
              onCustomChange?.(next);
            }}
            onBlur={onBlur}
            isInvalid={!!error}
            className={cn("space-y-2", radioGroupProps.className)}
          >
            {label && <Label {...slotProps?.label}>{label}</Label>}

            {options.map((option) => (
              <Radio
                key={option.value}
                value={option.value}
                className={slotProps?.radioWrapper?.className}
              >
                <Radio.Content>
                  <Radio.Control>
                    <Radio.Indicator />
                  </Radio.Control>
                  <Label {...slotProps?.radioLabel}>{option.label}</Label>
                </Radio.Content>
              </Radio>
            ))}

            {(errorMessage || helperText) &&
              (errorMessage ? (
                <FieldError
                  className={cn("ps-2", slotProps?.helperText?.className)}
                >
                  {errorMessage}
                </FieldError>
              ) : (
                <Description
                  className={cn("ps-2", slotProps?.helperText?.className)}
                >
                  {helperText}
                </Description>
              ))}
          </RadioGroup>
        );
      }}
    />
  );
}
