import {
  addExportVisitor$,
  addImportVisitor$,
  realmPlugin,
  type LexicalVisitor,
  type MDXEditorProps,
} from "@mdxeditor/editor";
import type { MdastNode } from "./content-image-node";

/** Raw HTML stays in the text as plain characters, as `MarkdownView` shows it. */
export const htmlAsTextPlugin = realmPlugin({
  init(realm) {
    realm.pub(addImportVisitor$, {
      testNode: "html",
      visitNode({ mdastNode, lexicalParent, actions }) {
        const text = {
          type: "text" as const,
          value: (mdastNode as MdastNode<"html">).value,
        };
        const isBlock = lexicalParent.getType() === "root";

        actions.visitChildren(
          {
            type: "root",
            children: isBlock
              ? [{ type: "paragraph", children: [text] }]
              : [text],
          },
          lexicalParent,
        );
      },
    });
  },
});

const SKIPPED_WHEN_EMPTY = ["heading", "quote"];

/** An image or a code block added at the edge of a heading leaves an empty heading behind. */
const emptyBlockExport: LexicalVisitor = {
  testLexicalNode: (node): node is typeof node =>
    SKIPPED_WHEN_EMPTY.includes(node.getType()) && node.getTextContent() === "",
  visitLexicalNode() {},
  priority: 1,
};

export const skipEmptyBlocksPlugin = realmPlugin({
  init(realm) {
    realm.pub(addExportVisitor$, emptyBlockExport);
  },
});

type Handlers = NonNullable<
  NonNullable<MDXEditorProps["toMarkdownOptions"]>["handlers"]
>;

const withoutTag: NonNullable<Handlers["emphasis"]> = (
  node,
  _parent,
  state,
  info,
) => state.containerPhrasing(node, info);

/** The API and `MarkdownView` know no HTML, so formats that need a tag, such as underline, lose it. */
export const TO_MARKDOWN_OPTIONS: MDXEditorProps["toMarkdownOptions"] = {
  bullet: "-",
  emphasis: "_",
  listItemIndent: "one",
  rule: "-",
  handlers: {
    html: () => "",
    mdxJsxTextElement: withoutTag,
  },
};
