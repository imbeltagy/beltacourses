import { cn } from "../../utils";

const NAME = "BeltaCourses";

type LogoProps = {
  /** Sizes the logo through its font size, such as `text-2xl`. */
  className?: string;
  /** `brand` is for a `bg-brand` background. */
  tone?: "default" | "brand";
};

const TONE_CLASSES = { default: "", brand: "logo--brand" };

export function Logo({ className, tone = "default" }: LogoProps) {
  return (
    <span
      dir="ltr"
      translate="no"
      className={cn(
        "font-heading inline-flex items-center gap-[0.53em] text-[1.1875rem] leading-none font-bold tracking-[-0.01em] whitespace-nowrap text-(--logo-text)",
        TONE_CLASSES[tone],
        className,
      )}
    >
      <Mark aria-hidden />
      {NAME}
    </span>
  );
}

export function LogoMark({ className, tone = "default" }: LogoProps) {
  return (
    <span
      className={cn(
        "inline-flex text-[1.1875rem]",
        TONE_CLASSES[tone],
        className,
      )}
    >
      <Mark role="img" aria-label={NAME} />
    </span>
  );
}

function Mark(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 48 48" className="size-[1.895em] shrink-0" {...props}>
      <rect width="48" height="48" rx="13" fill="var(--logo-tile)" />
      <path
        d="M14 9H26C27.5989 9.002 29.1605 9.48304 30.4833 10.3811C31.8062 11.2791 32.8296 12.5529 33.4215 14.0382C34.0135 15.5234 34.1468 17.152 33.8043 18.7137C33.4618 20.2755 32.6592 21.6988 31.5 22.8C33.1949 23.6976 34.5412 25.1361 35.3247 26.8867C36.1083 28.6373 36.2842 30.5995 35.8244 32.4616C35.3646 34.3236 34.2956 35.9785 32.7873 37.1632C31.279 38.3479 29.4179 38.9945 27.5 39H14C13.4696 39 12.9609 38.7893 12.5858 38.4142C12.2107 38.0391 12 37.5304 12 37V11C12 10.4696 12.2107 9.96086 12.5858 9.58579C12.9609 9.21071 13.4696 9 14 9Z"
        fill="var(--logo-letter)"
      />
      <path
        d="M19.5 17.5V30.5L30 24L19.5 17.5Z"
        fill="var(--logo-play)"
        stroke="var(--logo-play)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
