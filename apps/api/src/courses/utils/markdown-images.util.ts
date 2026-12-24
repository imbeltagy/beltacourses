import { AppException, ErrorCode } from '@repo/backend/errors';

/*
 * Finds every image a Markdown text could load. A missed image would let its owner track
 * the readers, so this does not try to parse all of Markdown: it reads the plain ways to
 * write an image, and refuses a text with anything image-like that it cannot read for sure.
 */

/** Text between brackets whose end is certain: no bracket, code, tag or line break inside. */
const LABEL = String.raw`(?:[^\[\]\\\x60<>|\r\n]|\\[^\r\n\x60<>|])*`;
const URL_CHARS = String.raw`[^\s<>()\[\]\\\x60|"']+`;
const TITLE = String.raw`(?:"[^"\[\]\\\x60<>|\r\n]*"|'[^'\[\]\\\x60<>|\r\n]*')`;

/** `![alt](url "title")` or `![alt](<url>)`, on one line. */
const INLINE_IMAGE = new RegExp(
  String.raw`!\[${LABEL}\]\([ \t]*(?:<(${URL_CHARS})>|(${URL_CHARS}))(?:[ \t]+${TITLE})?[ \t]*\)`,
  'y',
);

/** `![alt][label]`, `![label][]` or `![label]`. */
const REFERENCE_IMAGE = new RegExp(
  String.raw`!\[${LABEL}\](?:\[${LABEL}\])?(?![(\[])`,
  'y',
);

/** `[label]: url`, found from its end so that the label does not matter. */
const DEFINITION = /(?<=\]:)[\s>]*(?:<([^<>\n]*)>|(\S+))/g;

/** A whole HTML tag as CommonMark writes it. */
const HTML_TAG =
  /^<[a-z][a-z\d-]*(?:\s+[a-z_:][\w.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/i;

const SIMPLE_IMG_TAG =
  /^<img(?:\s+(?:src|alt|title|width|height)\s*=\s*(?:"[^"]*"|'[^']*'))+\s*\/?>$/i;

const LOADING_ATTRIBUTE =
  /[\s"'/](?:src|srcset|poster|background|xlink:href)\s*=/i;
const LOADING_HREF = /^<(?:image|use|link)\b[^]*[\s"'/]href\s*=/i;
const LOADING_DATA = /^<object\b[^]*[\s"'/]data\s*=/i;

/** A line that starts with a tag or a comment, also in a quote, a list or a footnote. */
const HTML_BLOCK = /^(?:[ \t>*+-]|\d+[.)]|\[\^[^\]\n]+\]:)*<[a-z!?/]/im;

/**
 * The image URLs, each once. Throws `INVALID_CONTENT_IMAGE` when the text has an image that
 * cannot be read for sure.
 */
export function extractImageUrls(markdown: string): string[] {
  const text = withoutCodeBlocks(markdown.replace(/\r\n?/g, '\n'));
  return [...new Set([...markdownImages(text), ...htmlImages(text)])];
}

function markdownImages(text: string): string[] {
  const urls: string[] = [];
  const lastResource = text.lastIndexOf('](');
  let usesDefinitions = false;

  for (
    let at = text.indexOf('![');
    at !== -1;
    at = text.indexOf('![', at + 1)
  ) {
    const inline = matchAt(INLINE_IMAGE, text, at);
    if (inline) {
      urls.push(inline[1] ?? (inline[2] as string));
    } else if (matchAt(REFERENCE_IMAGE, text, at) || lastResource < at) {
      usesDefinitions = true;
    } else {
      throw new AppException(ErrorCode.INVALID_CONTENT_IMAGE);
    }
  }

  // Which definition belongs to which image is hard to tell, so every one counts.
  return usesDefinitions
    ? [
        ...urls,
        ...[...text.matchAll(DEFINITION)].map(
          ([, bracketed, bare]) => bracketed ?? (bare as string),
        ),
      ]
    : urls;
}

function htmlImages(text: string): string[] {
  return text
    .split(/(?=<[a-z])/i)
    .filter((part) => /^<[a-z]/i.test(part))
    .flatMap((part) => {
      // A tag that is not well formed could end anywhere, so the whole part counts as one.
      const tag = HTML_TAG.exec(part)?.[0] ?? part;
      if (!loadsSomething(tag) && !/^<style\b[^]*(?:url\(|@import)/i.test(part))
        return [];
      if (!SIMPLE_IMG_TAG.test(tag)) {
        throw new AppException(ErrorCode.INVALID_CONTENT_IMAGE);
      }
      return [...tag.matchAll(/\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].map(
        ([, double, single]) => double ?? (single as string),
      );
    });
}

function loadsSomething(tag: string): boolean {
  return (
    LOADING_ATTRIBUTE.test(tag) ||
    LOADING_HREF.test(tag) ||
    LOADING_DATA.test(tag) ||
    /\burl\(/i.test(tag)
  );
}

/**
 * Leaves out fenced code blocks, so that a lesson can show code with images in it. When a
 * fence could be read in two ways, nothing is left out.
 */
function withoutCodeBlocks(text: string): string {
  const kept: string[] = [];
  let closingFence: RegExp | null = null;

  for (const line of text.split('\n')) {
    if (closingFence) {
      if (closingFence.test(line)) closingFence = null;
      continue;
    }
    const fence = /^(?:(`{3,})[^`]*|(~{3,}).*)$/.exec(line);
    const marks = fence?.[1] ?? fence?.[2];
    if (marks) {
      closingFence = new RegExp(`^ {0,3}${marks}${marks[0]}*[ \\t]*$`);
      kept.push('');
    } else {
      kept.push(line);
    }
  }

  const rest = kept.join('\n');
  return /```|~~~/.test(rest) || HTML_BLOCK.test(rest) ? text : rest;
}

function matchAt(
  pattern: RegExp,
  text: string,
  index: number,
): RegExpExecArray | null {
  pattern.lastIndex = index;
  return pattern.exec(text);
}
