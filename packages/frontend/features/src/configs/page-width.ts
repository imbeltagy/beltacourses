/** 1200px of content, for pages that are read or filled in rather than scanned. */
export const NARROW_PAGE_WIDTH = "max-w-[1248px]";

/** The `main` of a client page. It grows, so the footer stays at the bottom. */
export const CLIENT_PAGE = `mx-auto w-full flex-1 px-4 py-10 sm:px-6 md:py-16 ${NARROW_PAGE_WIDTH}`;
/** The card that holds a form, in the middle of a client page. */
export const FORM_CARD =
  "bg-card mx-auto w-full max-w-2xl rounded-2xl border p-4 sm:p-10";
