import { cn } from "@repo/frontend/utils";
import { CLIENT_PAGE } from "../../configs/page-width";
import {
  CenteredHeading,
  StartHeading,
  type PageHeadingProps,
} from "./page-heading";

const LAYOUTS = {
  /** For the dashboard. */
  start: {
    Heading: StartHeading,
    main: "mx-auto w-full max-w-[1536px] px-4 py-6 sm:px-6",
    body: "mt-6",
  },
  /** For the client app. */
  center: { Heading: CenteredHeading, main: CLIENT_PAGE, body: "mt-8" },
};

/** The page shell that a layout expects inside it, with the title and the main action. */
export function PageWrapper({
  align = "start",
  children,
  className,
  ...heading
}: PageHeadingProps & {
  align?: keyof typeof LAYOUTS;
  children: React.ReactNode;
  className?: string;
}) {
  const { Heading, main, body } = LAYOUTS[align];

  return (
    <main className={cn(main, className)}>
      <Heading {...heading} />
      <div className={body}>{children}</div>
    </main>
  );
}
