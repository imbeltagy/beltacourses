import {
  ImageNode,
  realmPlugin,
  addExportVisitor$,
  addImportVisitor$,
  addLexicalNode$,
  type EditorSubscription,
  type LexicalExportVisitor,
  type MdastImportVisitor,
} from "@mdxeditor/editor";
import type { ImageUpload } from "./image-upload";
import { ImageBlock } from "./image-block";

export type LexicalEditor = Parameters<EditorSubscription>[0];

type ExportVisitor = LexicalExportVisitor<
  ContentImageNode,
  MdastNode<"image"> | MdastNode<"paragraph">
>;
type MdastNodes =
  MdastImportVisitor<never> extends { testNode: infer Test }
    ? Parameters<Extract<Test, (...args: never[]) => unknown>>[0]
    : never;
export type MdastNode<Type extends MdastNodes["type"]> = Extract<
  MdastNodes,
  { type: Type }
>;

/**
 * An image of the text, or the place of one that is still uploading. MDXEditor's own image plugin inserts nothing
 * until the upload ends, shows no error, and accepts pictures from other sites in pasted HTML.
 */
export class ContentImageNode extends ImageNode {
  __upload?: ImageUpload;
  /** Alone in its paragraph (`true`), or between words. */
  __isBlock = true;

  static override getType() {
    return "content-image";
  }

  static override clone(node: ContentImageNode) {
    return new ContentImageNode(
      node.getSrc(),
      node.getAltText(),
      node.getTitle(),
      "inherit",
      "inherit",
      [],
      node.getKey(),
    );
  }

  /** No conversion from HTML: the pictures of other sites are not in our storage. */
  static override importDOM() {
    return null;
  }

  static override importJSON(json: ReturnType<ContentImageNode["exportJSON"]>) {
    return $createContentImageNode(json);
  }

  override afterCloneFrom(node: this) {
    super.afterCloneFrom(node);
    this.__upload = node.__upload;
    this.__isBlock = node.__isBlock;
  }

  override exportJSON() {
    return {
      type: "content-image",
      version: 1,
      src: this.getSrc(),
      altText: this.getAltText(),
      title: this.getTitle(),
      isBlock: this.__isBlock,
    };
  }

  override createDOM() {
    return document.createElement(this.__isBlock ? "div" : "span");
  }

  override isInline() {
    return !this.__isBlock;
  }

  /** Empty until the upload has ended. */
  override getSrc() {
    return this.__upload ? (this.__upload.url ?? "") : super.getSrc();
  }

  override decorate(editor: LexicalEditor) {
    return (
      <ImageBlock
        editor={editor}
        node={this}
        src={this.getSrc()}
        alt={this.getAltText()}
        upload={this.__upload}
      />
    );
  }
}

export function $createContentImageNode({
  src = "",
  altText = "",
  title,
  isBlock = true,
  upload,
}: {
  src?: string;
  altText?: string;
  title?: string;
  isBlock?: boolean;
  upload?: ImageUpload;
}) {
  const node = new ContentImageNode(src, altText, title);
  node.__isBlock = isBlock;
  node.__upload = upload;
  return node;
}

function toNode(image: MdastNode<"image">, isBlock: boolean) {
  return $createContentImageNode({
    src: image.url,
    altText: image.alt ?? "",
    title: image.title ?? undefined,
    isBlock,
  });
}

const inlineImageImport: MdastImportVisitor<MdastNode<"image">> = {
  testNode: "image",
  visitNode({ mdastNode, actions }) {
    actions.addAndStepInto(toNode(mdastNode, false));
  },
};

const blockImageImport: MdastImportVisitor<MdastNode<"paragraph">> = {
  testNode: (node) =>
    node.type === "paragraph" &&
    node.children.length === 1 &&
    node.children[0]?.type === "image",
  visitNode({ mdastNode, lexicalParent, actions }) {
    const [image] = mdastNode.children;

    if (image?.type === "image" && lexicalParent.getType() === "root") {
      (lexicalParent as unknown as { append(node: ImageNode): void }).append(
        toNode(image, true),
      );
    } else {
      actions.nextVisitor();
    }
  },
  priority: 1,
};

const imageExport: ExportVisitor = {
  testLexicalNode: (node): node is ContentImageNode =>
    node instanceof ContentImageNode,
  visitLexicalNode({ lexicalNode, mdastParent, actions }) {
    const url = lexicalNode.getSrc();
    if (!url) return;

    const image: MdastNode<"image"> = {
      type: "image",
      url,
      alt: lexicalNode.getAltText(),
      title: lexicalNode.getTitle() || null,
    };
    actions.appendToParent(
      mdastParent,
      lexicalNode.isInline() ? image : { type: "paragraph", children: [image] },
    );
  },
};

export const contentImagePlugin = realmPlugin({
  init(realm) {
    realm.pubIn({
      [addLexicalNode$]: ContentImageNode,
      [addImportVisitor$]: [inlineImageImport, blockImageImport],
      [addExportVisitor$]: imageExport,
    });
  },
});
