const COVER = "absolute h-auto w-52 rounded-2xl";

/** Four made-up course covers beside the search, only for decoration. */
export function HeroCovers() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden max-xl:hidden"
    >
      <svg viewBox="0 0 208 148" className={`${COVER} -start-6 top-16`}>
        <rect width="208" height="148" className="fill-brand" />
        <circle cx="120" cy="80" r="90" className="fill-highlight/20" />
        <circle cx="120" cy="80" r="46" className="fill-highlight" />
        <circle cx="120" cy="80" r="27" className="fill-brand" />
        <circle cx="108" cy="68" r="8" className="fill-brand-foreground" />
      </svg>
      <svg viewBox="0 0 208 118" className={`${COVER} start-12 top-66`}>
        <rect width="208" height="118" className="fill-primary" />
        <path
          d="M50 34C50 86 158 86 158 34"
          fill="none"
          strokeWidth="32"
          strokeLinecap="round"
          className="stroke-highlight-soft dark:stroke-brand-foreground"
        />
        <circle cx="104" cy="101" r="8" className="fill-highlight" />
      </svg>
      <svg viewBox="0 0 208 148" className={`${COVER} -end-6 top-16`}>
        <rect width="208" height="148" className="fill-highlight" />
        <g strokeWidth="11" strokeLinecap="round" className="stroke-brand">
          <path d="M44 122h40M44 92h40M100 122h40M100 92h40M100 62h40M156 122h40M156 92h40M156 62h40M156 32h40" />
        </g>
        <g
          strokeWidth="11"
          strokeLinecap="round"
          className="stroke-brand-foreground"
        >
          <path d="M44 107h40M100 107h40M100 77h40M156 107h40M156 77h40M156 47h40" />
        </g>
      </svg>
      <svg viewBox="0 0 208 118" className={`${COVER} end-12 top-66`}>
        <rect width="208" height="118" className="fill-primary-tint" />
        <path
          d="M32 82V50a28 28 0 0 1 56 0v32z"
          className="fill-highlight-soft dark:fill-brand-foreground"
        />
        <circle cx="60" cy="56" r="13" className="fill-highlight" />
        <rect y="96" width="208" height="22" className="fill-brand" />
        <rect
          x="104"
          y="66"
          width="84"
          height="22"
          rx="8"
          className="fill-primary"
        />
      </svg>
    </div>
  );
}
