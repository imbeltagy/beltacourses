"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Eye, EyeOff } from "lucide-react";
import { Button, InputGroup, Tooltip } from "../../../ui";

/** The control of a password `TextField`. Each one shows or hides its own value. */
export function PasswordControl(
  props: React.ComponentProps<typeof InputGroup.Input>,
) {
  const t = useTranslations("common");
  const [isVisible, setIsVisible] = useState(false);
  const label = isVisible ? t("hidePassword") : t("showPassword");
  const Icon = isVisible ? EyeOff : Eye;

  return (
    <InputGroup fullWidth>
      <InputGroup.Input {...props} type={isVisible ? "text" : "password"} />
      <InputGroup.Suffix className="px-1">
        <Tooltip delay={300}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            isIconOnly
            aria-label={label}
            onPress={() => setIsVisible(!isVisible)}
          >
            <Icon aria-hidden="true" className="size-4" />
          </Button>
          <Tooltip.Content>{label}</Tooltip.Content>
        </Tooltip>
      </InputGroup.Suffix>
    </InputGroup>
  );
}
