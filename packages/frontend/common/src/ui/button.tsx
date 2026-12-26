"use client";

import { Button as HeroButton, Spinner } from "@heroui/react";
import type { ComponentProps } from "react";

export type ButtonProps = ComponentProps<typeof HeroButton>;

export function Button({ children, ...props }: ButtonProps) {
  return (
    <HeroButton {...props}>
      {(state) => (
        <>
          {state.isPending && <Spinner aria-hidden color="current" size="sm" />}
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </HeroButton>
  );
}
