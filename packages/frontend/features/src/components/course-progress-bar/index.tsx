import { ProgressBar } from "@repo/frontend/ui";

export function CourseProgressBar({
  percent,
  label,
}: {
  percent: number;
  label: string;
}) {
  return (
    <ProgressBar aria-label={label} value={percent} size="sm">
      <ProgressBar.Track>
        <ProgressBar.Fill />
      </ProgressBar.Track>
    </ProgressBar>
  );
}
