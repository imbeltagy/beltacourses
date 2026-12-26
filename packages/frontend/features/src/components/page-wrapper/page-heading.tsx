export type PageHeadingProps = {
  title: string;
  /** Shown after the title, such as a role. */
  badge?: React.ReactNode;
  description?: string;
  /** Shown with the title, such as a logo. */
  image?: React.ReactNode;
  /** Usually a primary button. */
  action?: React.ReactNode;
};

/** The heading of a client page, with everything in the middle. */
export function CenteredHeading({
  title,
  badge,
  description,
  image,
  action,
}: PageHeadingProps) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {image}
      <h1 className="text-3xl font-bold text-balance wrap-anywhere md:text-[2.5rem] md:leading-tight">
        {title}
      </h1>
      {badge}
      {description && (
        <p className="text-muted max-w-2xl wrap-anywhere">
          <bdi>{description}</bdi>
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** The heading of a staff page: the title at the start, the action at the end. */
export function StartHeading({
  title,
  badge,
  description,
  image,
  action,
}: PageHeadingProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        {image}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-2xl font-bold wrap-anywhere md:text-3xl">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="text-muted mt-1 text-sm wrap-anywhere">
              <bdi>{description}</bdi>
            </p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}
