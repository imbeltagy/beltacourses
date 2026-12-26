import { ProgressBar } from "@repo/frontend/ui";

const TONES = {
  default: { bar: "", track: "" },
  brand: {
    bar: "[--progress-bar-fill:var(--highlight)]",
    track: "bg-brand-foreground/20",
  },
};

export function CourseProgressBar({
  percent,
  label,
  tone = "default",
}: {
  percent: number;
  label: string;
  /** `brand` is for a `bg-brand` background. */
  tone?: keyof typeof TONES;
}) {
  const { bar, track } = TONES[tone];

  return (
    <ProgressBar aria-label={label} value={percent} className={bar}>
      <ProgressBar.Track className={track}>
        <ProgressBar.Fill />
      </ProgressBar.Track>
    </ProgressBar>
  );
}
