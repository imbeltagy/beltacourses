import type { ComponentProps } from "react";
import Markdown, { type Components, type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "../../utils";
import "../../styles/markdown-content.css";

type RehypePlugin = Extract<
  NonNullable<Options["rehypePlugins"]>[number],
  (...args: never[]) => unknown
>;

/** Each top-level block takes the direction of its own text; code is always left to right. */
const blockDirection: RehypePlugin = () => (tree) => {
  for (const node of tree.children) {
    if (node.type === "element") {
      node.properties.dir = node.tagName === "pre" ? "ltr" : "auto";
    }
  }
};

const COMPONENTS: Components = {
  a: MarkdownLink,
  img: MarkdownImage,
  table: MarkdownTable,
};

/** Read-only Markdown, also in server components. Raw HTML is shown as plain text. */
export function MarkdownView({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <div className={cn("markdown-content", className)}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[blockDirection]}
        components={COMPONENTS}
      >
        {children}
      </Markdown>
    </div>
  );
}

function MarkdownLink({
  href,
  title,
  children,
}: ComponentProps<"a"> & { node?: unknown }) {
  // An address that is not safe arrives empty.
  if (!href) return <>{children}</>;
  if (href.startsWith("#")) return <a href={href}>{children}</a>;

  return (
    <a
      href={href}
      title={title}
      target="_blank"
      rel="noopener noreferrer nofollow"
    >
      {children}
    </a>
  );
}

function MarkdownImage({
  src,
  alt,
  title,
}: ComponentProps<"img"> & { node?: unknown }) {
  return (
    <img
      src={src}
      alt={alt ?? ""}
      title={title}
      loading="lazy"
      decoding="async"
    />
  );
}

function MarkdownTable({
  dir,
  children,
}: ComponentProps<"table"> & { node?: unknown }) {
  return (
    <div className="markdown-table">
      <table dir={dir}>{children}</table>
    </div>
  );
}
