import { useTranslations } from "next-intl";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button, Spinner } from "../../ui";
import { cn } from "../../utils";

/** Covers the player while its URL is on the way, or when it could not be played. */
export function VideoStatus({
  isFailed,
  onRetry,
  className,
}: {
  isFailed: boolean;
  onRetry: () => void;
  className?: string;
}) {
  const t = useTranslations("videoPlayer");
  const tCommon = useTranslations("common");

  if (!isFailed) {
    return (
      <div
        role="status"
        aria-label={t("loading")}
        className={cn(
          "absolute inset-0 z-50 flex items-center justify-center",
          className,
        )}
      >
        <Spinner aria-hidden color="current" size="xl" />
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={cn(
        "absolute inset-0 z-50 flex flex-col items-center justify-center gap-2 bg-black/80 p-4 text-center text-white",
        className,
      )}
    >
      <TriangleAlert aria-hidden className="size-7" />
      <p className="font-medium">{t("failed")}</p>
      <p className="text-sm text-white/75 max-sm:hidden">{t("failedHint")}</p>
      <Button
        size="sm"
        className="mt-1 bg-white text-black hover:bg-white/90"
        onPress={onRetry}
      >
        <RotateCcw aria-hidden />
        {tCommon("tryAgain")}
      </Button>
    </div>
  );
}
