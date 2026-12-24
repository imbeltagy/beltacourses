"use client";

import { useLocale, useTranslations } from "next-intl";
import { Drawer } from "@repo/frontend/ui";
import { getDirection } from "@repo/frontend/i18n/routing";
import { cn } from "@repo/frontend/utils";

/** A panel at the end side of the page. Mount it only while it is open. */
export function DetailsDrawer({
  title,
  description,
  className,
  onClose,
  footer,
  children,
}: {
  title: string;
  description?: string;
  className?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const dir = getDirection(useLocale());

  return (
    <Drawer.Backdrop isOpen onOpenChange={(open) => !open && onClose()}>
      {/* HeroUI's "left" is the start of the line, which is the right side in Arabic. */}
      <Drawer.Content
        placement={dir === "rtl" ? "left" : "right"}
        className="rtl:flex-row-reverse"
      >
        <Drawer.Dialog className={cn("w-[480px] max-w-full", className)}>
          <Drawer.CloseTrigger aria-label={t("close")} />
          <Drawer.Header className="gap-1 pe-10">
            <Drawer.Heading className="text-lg font-semibold wrap-anywhere">
              {title}
            </Drawer.Heading>
            {description && (
              <p className="text-muted text-sm wrap-anywhere">{description}</p>
            )}
          </Drawer.Header>
          <Drawer.Body className="text-foreground flex flex-col gap-4 text-sm">
            {children}
          </Drawer.Body>
          {footer && (
            <Drawer.Footer className="flex-wrap">{footer}</Drawer.Footer>
          )}
        </Drawer.Dialog>
      </Drawer.Content>
    </Drawer.Backdrop>
  );
}
