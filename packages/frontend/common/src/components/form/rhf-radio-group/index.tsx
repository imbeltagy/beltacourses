import { Controller, useFormContext } from "react-hook-form";
import { FieldError, Label, Radio, RadioGroup } from "../../../ui";

export function RHFRadioGroup({
  name,
  label,
  options,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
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
        <RadioGroup
          ref={ref}
          name={name}
          orientation="horizontal"
          value={value ?? ""}
          onChange={onChange}
          onBlur={onBlur}
          isInvalid={!!error}
          className="gap-y-2"
        >
          <Label className="w-full">{label}</Label>

          {options.map((option) => (
            <Radio key={option.value} value={option.value}>
              <Radio.Content>
                <Radio.Control>
                  <Radio.Indicator />
                </Radio.Control>
                <Label>{option.label}</Label>
              </Radio.Content>
            </Radio>
          ))}

          {error && (
            <FieldError className="w-full ps-2">{error.message}</FieldError>
          )}
        </RadioGroup>
      )}
    />
  );
}
