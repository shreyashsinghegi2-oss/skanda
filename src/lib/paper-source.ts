import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inlineText, parseMarkdown, type Block } from './markdown-lite';

export interface Paper {
  title: string;
  /** The abstract's paragraphs, without its heading. */
  abstract: Block[];
  /** Everything after the title block: the abstract and every numbered section. */
  body: Block[];
  toc: { id: string; text: string }[];
}

/** Splits parsed paper blocks into title, abstract, body and contents. */
export function splitPaper(blocks: Block[]): Paper {
  const titleBlock = blocks.find(b => b.t === 'h' && b.level === 1);
  const title = titleBlock && titleBlock.t === 'h' ? inlineText(titleBlock.v) : 'SKANDA research paper';
  const firstH2 = blocks.findIndex(b => b.t === 'h' && b.level === 2);
  const body = firstH2 >= 0 ? blocks.slice(firstH2) : blocks;
  const nextH2 = body.findIndex((b, i) => i > 0 && b.t === 'h' && b.level === 2);
  const abstract = body.slice(1, nextH2 > 0 ? nextH2 : undefined);
  const toc = body.flatMap(b => (b.t === 'h' && b.level === 2 ? [{ id: b.id, text: inlineText(b.v) }] : []));
  return { title, abstract, body, toc };
}

/** The research paper, read from docs/RESEARCH_PAPER.md when the page is built. */
export function loadPaper(): Paper {
  return splitPaper(parseMarkdown(readFileSync(join(process.cwd(), 'docs', 'RESEARCH_PAPER.md'), 'utf8')));
}
