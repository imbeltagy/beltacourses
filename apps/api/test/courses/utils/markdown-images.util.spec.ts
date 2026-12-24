import { ErrorCode } from '@repo/backend/errors';
import { extractImageUrls } from '../../../src/courses/utils/markdown-images.util';
import { errorWith } from '../../helpers/error-with';

const URL = 'https://bucket.s3.eu.amazonaws.com/public/2026/08/a-b.png';
const EVIL = 'https://evil.example/pixel.gif';

describe('extractImageUrls', () => {
  it.each([
    ['plain', `![alt](${URL})`],
    ['no alt', `![](${URL})`],
    ['a double-quoted title', `![alt](${URL} "a title")`],
    ['a single-quoted title', `![alt](${URL} 'a title')`],
    ['angle brackets', `![alt](<${URL}>)`],
    ['spaces around it', `![alt](  ${URL}  )`],
    ['an escaped bracket in the alt', String.raw`![a \[1\]](${URL})`],
    ['inside a link', `[![alt](${URL})](https://example.com)`],
    ['a full reference', `![alt][pic]\n\n[pic]: ${URL} "title"`],
    ['a collapsed reference', `![pic][]\n\n[pic]: <${URL}>`],
    ['a shortcut reference', `![pic]\n\n[PIC]:\n  ${URL}`],
    ['a definition in a quote', `![pic]\n\n> [pic]:\n> ${URL}`],
    ['an img tag', `<img src="${URL}">`],
    ['an img tag in capitals', `<IMG alt='x' SRC = '${URL}' width="10" />`],
    ['twice', `![a](${URL}) ![b](${URL})`],
  ])('reads an image written with %s', (_, markdown) => {
    expect(extractImageUrls(markdown)).toEqual([URL]);
  });

  it.each([
    ['nothing', ''],
    ['a link', `[site](${EVIL})`],
    ['an exclamation mark before a link', `Look! [site](${EVIL})`],
    ['a reference link', `[site][s]\n\n[s]: ${EVIL}`],
    ['code with `![`', 'Use `if (![1, 2].includes(x))` here.'],
    ['a tag that loads nothing', 'The `<img>` tag, `List<Object>`, a < b.'],
    ['an HTML link', `<a href="${EVIL}">x</a>`],
    [
      'a fenced block',
      `\`\`\`html\n<img src="${EVIL}">\n![x](${EVIL})\n\`\`\``,
    ],
    [
      'a fenced block after an inline tag',
      `a<br>b\n\n\`\`\`\n![x](${EVIL})\n\`\`\``,
    ],
    ['a tilde block', `~~~\n![x](${EVIL})\n\`\`\`\n![x](${EVIL})\n~~~`],
    ['an unclosed fence', `text\n\n\`\`\`\n![x](${EVIL})`],
  ])('finds no image in %s', (_, markdown) => {
    expect(extractImageUrls(markdown)).toEqual([]);
  });

  it.each([
    ['an external image', `![x](${EVIL})`],
    ['a data: image', '![x](data:image/png;base64,AAAA)'],
    ['a relative image', '![x](/pixel.gif)'],
    ['a link title that hides one', `![a](${URL} "t") ![x](${EVIL})`],
    ['an image after a closed fence', `\`\`\`\ncode\n\`\`\`\n![x](${EVIL})`],
    [
      'a fence in a list',
      `- \`\`\`\n\n\`\`\`\n![x](${EVIL})\n\`\`\`\n![x](${EVIL})`,
    ],
    ['a fence in an HTML block', `<!--\n\`\`\`\n-->\n\n![x](${EVIL})\n\`\`\``],
    ['a fence right after a tag', `<div>\n\`\`\`\n\n![x](${EVIL})`],
    [
      'a fence in a footnote comment',
      `[^a]: <!--\n\`\`\`\n-->\n\n![x](${EVIL})`,
    ],
    ['a fence behind a BOM', `\uFEFF\`\`\`\na\n\`\`\`\n![x](${EVIL})\n\`\`\``],
    ['old line breaks', `\`\`\`\ra\r\`\`\`\r![x](${EVIL})`],
    ['a definition that a decoy covers', `![a](\n\n${URL})\n\n[a]: ${EVIL}`],
    ['a table cell', `| a |\n|-|\n| ![a](${URL}|b) |\n\n[a]: ${EVIL}`],
    ['a definition over two lines', `![a]\n\n[a]:\n${EVIL}`],
    ['an img tag with a data: source', '<img src="data:image/png;base64,A">'],
    ['a second source', `<img src="${URL}" src="${EVIL}">`],
  ])('does not miss %s', (_, markdown) => {
    let urls: string[] = [];
    try {
      urls = extractImageUrls(markdown);
    } catch {
      return; // Refused, which is as good.
    }
    expect(urls.some((url) => url !== URL)).toBe(true);
  });

  it.each([
    ['nested brackets', `![a [b] c](${EVIL})`],
    ['a code span in the alt', `![a \`[\` b](${EVIL})`],
    ['an alt over two lines', `![a\nb](${EVIL})`],
    ['parentheses in the url', '![a](https://evil.example/(x).gif)'],
    ['a title in parentheses', `![a](${EVIL} (title))`],
    ['an unquoted source', `<img src=${EVIL}>`],
    ['a source set', `<img src="${URL}" srcset="${EVIL} 2x">`],
    ['a tag cut by a quoted sign', `<img alt=">" src="${EVIL}" onload="x">`],
    ['a picture', `<picture><source srcset="${EVIL}"></picture>`],
    ['a video', `<video poster="${EVIL}"></video>`],
    ['an SVG image', `<svg><image href="${EVIL}" /></svg>`],
    ['an iframe', `<iframe src="${EVIL}"></iframe>`],
    ['an object', `<object data="${EVIL}"></object>`],
    ['a style attribute', `<p style="background:url(${EVIL})">x</p>`],
    ['a style tag', `<style>p{background:url(${EVIL})}</style>`],
    ['a stylesheet', `<link rel="stylesheet" href="${EVIL}">`],
    ['an unclosed tag', `<img src="${EVIL}"`],
  ])('refuses %s', (_, markdown) => {
    expect(() => extractImageUrls(markdown)).toThrow(
      errorWith(ErrorCode.INVALID_CONTENT_IMAGE),
    );
  });

  it.each([
    ['openers', '!['],
    ['escapes', '![\\a'],
    ['tags', '<img '],
    ['open attributes', '<a b '],
    ['spaces in a tag', '<a' + ' '.repeat(1000)],
    ['definitions', ']:   '],
    ['fences', '```\n'],
    ['quotes', '![a](b "'],
  ])('reads 100 000 characters of %s quickly', (_, piece) => {
    const markdown = piece.repeat(Math.ceil(100_000 / piece.length));
    const start = performance.now();
    try {
      extractImageUrls(markdown);
    } catch {
      // Refusing it is fine.
    }
    expect(performance.now() - start).toBeLessThan(500);
  });
});
