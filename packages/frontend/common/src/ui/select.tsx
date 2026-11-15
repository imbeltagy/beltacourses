"use client";

import {
  useMemo,
  useRef,
  useState,
  type Key,
  type ReactNode,
  type Ref,
} from "react";
import { CheckIcon } from "lucide-react";
import {
  Description,
  FieldError,
  Label,
  ListBox,
  Select as HeroSelect,
} from "@heroui/react";
import { cn } from "../utils";

type SelectBaseProps<T> = {
  options: T[];
  /** Stable, unique id of an option. Also the HeroUI item key. */
  identifier: (option: T) => string;
  /**
   * Called with the clicked option. It never receives the next value: in
   * `multiple` mode the consumer adds the option to `value` or removes it.
   */
  onSelect: (option: T) => void;
  /** An option inside the menu. */
  renderListItem: (option: T) => ReactNode;
  /** An option in the trigger. In `multiple` mode, called once per selected option. */
  renderLabel: (option: T) => ReactNode;
  /** Typeahead text of an option. Defaults to `identifier`. */
  textValue?: (option: T) => string;
  /** Keep the menu open after a selection. Defaults to `false`. */
  keepListShown?: boolean;
  placeholder?: string;
  label?: ReactNode;
  description?: ReactNode;
  /** Shown instead of `description`; pair with `isInvalid`. */
  errorMessage?: ReactNode;
  name?: string;
  onBlur?: () => void;
  ref?: Ref<HTMLDivElement>;
  isDisabled?: boolean;
  isInvalid?: boolean;
  className?: string;
  "aria-label"?: string;
};

type SelectSingleProps<T> = {
  multiple?: false;
  /** `null` when nothing is selected. */
  value: T | null;
};

type SelectMultipleProps<T> = {
  multiple: true;
  /** `[]` when nothing is selected. Selected options get a check mark. */
  value: T[];
};

export type SelectProps<T> = SelectBaseProps<T> &
  (SelectSingleProps<T> | SelectMultipleProps<T>);

/**
 * Select over arbitrary option objects, controlled by the consumer.
 *
 * Built on HeroUI's `Select`: this adds the typed `options` / `identifier`
 * API, custom item and label rendering, and `keepListShown`. `ui/index.ts`
 * exports it as `Select`, shadowing HeroUI's own.
 */
export function Select<T>(props: SelectProps<T>) {
  const {
    options,
    identifier,
    onSelect,
    renderListItem,
    renderLabel,
    textValue,
    keepListShown = false,
    placeholder,
    label,
    description,
    errorMessage,
    name,
    onBlur,
    ref,
    isDisabled,
    isInvalid,
    className,
  } = props;
  const multiple = props.multiple === true;

  const selected = useMemo<T[]>(() => {
    if (props.multiple === true) return props.value;
    return props.value === null || props.value === undefined
      ? []
      : [props.value];
  }, [props.multiple, props.value]);

  // Ids once, so every membership check below is a Set lookup, not a scan.
  const selectedIds = useMemo(
    () => new Set(selected.map(identifier)),
    [selected, identifier],
  );
  const optionsById = useMemo(
    () => new Map(options.map((option) => [identifier(option), option])),
    [options, identifier],
  );

  const [isOpen, setIsOpen] = useState(false);
  // Set while a selection is being handled, so the close that React Aria fires
  // right after it can be told apart from an outside click or Escape.
  const selectingRef = useRef(false);

  const handleOpenChange = (next: boolean) => {
    if (!next && selectingRef.current) {
      selectingRef.current = false;
      if (keepListShown) return;
    }
    setIsOpen(next);
  };

  const handleChange = (key: Key | Key[] | null) => {
    selectingRef.current = true;
    queueMicrotask(() => {
      selectingRef.current = false;
    });

    // Multiple mode reports the whole next selection; the clicked option is
    // the one that differs from what is selected now.
    const nextIds = (key === null ? [] : Array.isArray(key) ? key : [key]).map(
      String,
    );
    const nextSet = new Set(nextIds);
    const clickedId =
      nextIds.find((id) => !selectedIds.has(id)) ??
      [...selectedIds].find((id) => !nextSet.has(id));
    const clicked =
      clickedId === undefined ? undefined : optionsById.get(clickedId);
    if (clicked !== undefined) onSelect(clicked);

    if (!keepListShown) setIsOpen(false);
  };

  const selectProps = {
    className: cn("w-full", className),
    ref,
    name,
    onBlur,
    placeholder,
    isDisabled,
    isInvalid,
    isOpen,
    onOpenChange: handleOpenChange,
    "aria-label": props["aria-label"],
  };

  const children = (
    <>
      {label && <Label>{label}</Label>}
      <HeroSelect.Trigger>
        <HeroSelect.Value>
          {({ isPlaceholder }) =>
            isPlaceholder ? (
              placeholder
            ) : (
              <span className="flex flex-wrap items-center gap-1.5">
                {selected.map((option) => (
                  <span key={identifier(option)} className="inline-flex">
                    {renderLabel(option)}
                  </span>
                ))}
              </span>
            )
          }
        </HeroSelect.Value>
        <HeroSelect.Indicator />
      </HeroSelect.Trigger>
      <HeroSelect.Popover>
        <ListBox>
          {options.map((option) => {
            const id = identifier(option);
            return (
              <ListBox.Item
                key={id}
                id={id}
                textValue={textValue ? textValue(option) : id}
                className="data-[selected=true]:bg-default"
              >
                <div className="flex w-full items-center gap-2">
                  <div className="min-w-0 flex-1">{renderListItem(option)}</div>
                  {multiple && selectedIds.has(id) && (
                    <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
                  )}
                </div>
              </ListBox.Item>
            );
          })}
        </ListBox>
      </HeroSelect.Popover>
      {errorMessage ? (
        <FieldError className="ps-2">{errorMessage}</FieldError>
      ) : (
        description && <Description className="ps-2">{description}</Description>
      )}
    </>
  );

  if (multiple) {
    return (
      <HeroSelect<object, "multiple">
        {...selectProps}
        selectionMode="multiple"
        value={[...selectedIds]}
        onChange={(keys) => handleChange(keys)}
      >
        {children}
      </HeroSelect>
    );
  }

  return (
    <HeroSelect<object, "single">
      {...selectProps}
      value={[...selectedIds][0] ?? null}
      onChange={(key) => handleChange(key)}
    >
      {children}
    </HeroSelect>
  );
}
