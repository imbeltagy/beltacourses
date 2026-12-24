import {
  convertSelectionToNode$,
  currentBlockType$,
  usedLexicalNodes$,
  useRealm,
} from "@mdxeditor/editor";

const NODE_TYPES = {
  h2: "heading",
  quote: "quote",
  paragraph: "paragraph",
} as const;

/** Turns the selected blocks into headings or quotes, and back into paragraphs. */
export function useToggleBlock() {
  const realm = useRealm();

  return (block: "h2" | "quote") => {
    const next =
      realm.getValue(currentBlockType$) === block ? "paragraph" : block;
    // MDXEditor does not export the block classes, only the list of the ones in use.
    const BlockNode = realm
      .getValue(usedLexicalNodes$)
      .find((node) => node.getType() === NODE_TYPES[next]) as unknown as
      | (new (tag?: string) => never)
      | undefined;
    if (!BlockNode) return;

    realm.pub(
      convertSelectionToNode$,
      () => new BlockNode(next === "h2" ? "h2" : undefined),
    );
  };
}
