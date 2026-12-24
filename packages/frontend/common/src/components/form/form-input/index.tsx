import type { Ref } from "react";
import {
  Description,
  FieldError,
  Input,
  Label,
  TextArea,
  TextField,
} from "../../../ui";
import { cn } from "../../../utils";
import { PasswordControl } from "./password-control";

interface InputType extends Omit<
  React.ComponentProps<"input">,
  "value" | "onChange" | "ref"
> {
  multiline?: false;
  ref?: Ref<HTMLInputElement>;
}
interface TextareaType extends Omit<
  React.ComponentProps<"textarea">,
  "value" | "onChange" | "ref"
> {
  multiline: true;
  ref?: Ref<HTMLTextAreaElement>;
}

export type FormInputProps = {
  label?: string;
  helperText?: string;
  multiline?: boolean;
  error?: boolean;
  /** Receives the new string, not the DOM event. */
  value?: string;
  onChange?: (value: string) => void;
  slotProps?: {
    label?: Omit<React.ComponentProps<typeof Label>, "children">;
    helperText?: Omit<React.ComponentProps<"p">, "children">;
  };
} & (InputType | TextareaType);

export function FormInput({
  label,
  helperText,
  multiline,
  error,
  slotProps,
  value,
  onChange,
  onBlur,
  name,
  disabled,
  required,
  autoComplete,
  ...inputProps
}: FormInputProps) {
  // Only `<input>` has a type; the textarea half of the union does not.
  const { type, ...fieldProps } = inputProps as { type?: string };
  const Component = multiline
    ? TextArea
    : type === "password"
      ? PasswordControl
      : Input;

  return (
    <TextField
      fullWidth
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      onBlur={onBlur as React.FocusEventHandler<HTMLDivElement> | undefined}
      isDisabled={disabled}
      isRequired={required}
      isInvalid={error}
      autoComplete={autoComplete}
    >
      {label && <Label {...slotProps?.label}>{label}</Label>}

      <Component
        // Component is a union of two element types; TS can't narrow a spread onto it.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        {...(fieldProps as any)}
      />

      {helperText &&
        (error ? (
          <FieldError
            {...(slotProps?.helperText as object)}
            className={cn("ps-2", slotProps?.helperText?.className)}
          >
            {helperText}
          </FieldError>
        ) : (
          <Description
            {...(slotProps?.helperText as object)}
            className={cn("ps-2", slotProps?.helperText?.className)}
          >
            {helperText}
          </Description>
        ))}
    </TextField>
  );
}
