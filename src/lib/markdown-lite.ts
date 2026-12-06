/**
 * Just enough Markdown for SKANDA's long-form docs (the research paper):
 * headings, paragraphs, block quotes, lists, tables and inline bold,
 * italic, code and http(s) links. No HTML passes through: everything becomes typed blocks
 * that React renders as text, so the source can never inject markup.
 */

export type Inline =
  | { t: 'text'; v: string }
  | { t: 'strong'; v: Inline[] }
  | { t: 'em'; v: Inline[] }
  | { t: 'code'; v: string }
  | { t: 'link'; href: string; v: Inline[] };

export type Block =
  | { t: 'h'; level: 1 | 2 | 3 | 4; id: string; v: Inline[] }
  | { t: 'p'; v: Inline[] }
  | { t: 'quote'; v: Inline[] }
  | { t: 'ul'; items: Inline[][] }
  | { t: 'ol'; items: Inline[][] }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] };

/** A URL-fragment id for a heading: "5.1 Design principles" -> "5-1-design-principles". */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseInline(src: string): Inline[] {
  const out: Inline[] = [];
  let buf = '';
  const flush = () => { if (buf) { out.push({ t: 'text', v: buf }); buf = ''; } };
  let i = 0;
  while (i < src.length) {
    const rest = src.slice(i);
    if (rest.startsWith('`')) {
      const end = src.indexOf('`', i + 1);
      if (end > i) { flush(); out.push({ t: 'code', v: src.slice(i + 1, end) }); i = end + 1; continue; }
    }
    if (rest.startsWith('[')) {
      const m = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/.exec(rest);
      if (m) { flush(); out.push({ t: 'link', href: m[2], v: parseInline(m[1]) }); i += m[0].length; continue; }
    }
    if (rest.startsWith('**')) {
      const end = src.indexOf('**', i + 2);
      if (end > i + 2) { flush(); out.push({ t: 'strong', v: parseInline(src.slice(i + 2, end)) }); i = end + 2; continue; }
    }
    if (rest.startsWith('*') && !rest.startsWith('**')) {
      const end = src.indexOf('*', i + 1);
      if (end > i + 1 && src[end + 1] !== '*') { flush(); out.push({ t: 'em', v: parseInline(src.slice(i + 1, end)) }); i = end + 1; continue; }
    }
    buf += src[i];
    i += 1;
  }
  flush();
  return out;
}

/** The plain text of inline content, for ids and tables of contents. */
export function inlineText(v: Inline[]): string {
  return v.map(n => (n.t === 'text' || n.t === 'code' ? n.v : inlineText(n.v))).join('');
}

const cells = (line: string): string[] => line.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
const isRule = (line: string): boolean => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line);

export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  const used = new Map<string, number>();
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }

    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const v = parseInline(h[2].trim());
      let id = slugify(inlineText(v)) || 'section';
      const n = used.get(id) ?? 0;
      used.set(id, n + 1);
      if (n) id = `${id}-${n + 1}`;
      blocks.push({ t: 'h', level: h[1].length as 1 | 2 | 3 | 4, id, v });
      i += 1;
      continue;
    }

    if (line.startsWith('>')) {
      const parts: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) { parts.push(lines[i].replace(/^>\s?/, '')); i += 1; }
      blocks.push({ t: 'quote', v: parseInline(parts.join(' ').trim()) });
      continue;
    }

    if (line.trim().startsWith('|') && i + 1 < lines.length && isRule(lines[i + 1])) {
      const head = cells(line).map(parseInline);
      i += 2;
      const rows: Inline[][][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(cells(lines[i]).map(parseInline)); i += 1; }
      blocks.push({ t: 'table', head, rows });
      continue;
    }

    const bullet = /^\s*[-*]\s+(.*)$/;
    const ordered = /^\s*\d+\.\s+(.*)$/;
    if (bullet.test(line) || ordered.test(line)) {
      const kind = bullet.test(line) ? 'ul' : 'ol';
      const re = kind === 'ul' ? bullet : ordered;
      const items: Inline[][] = [];
      while (i < lines.length && re.test(lines[i])) { items.push(parseInline(re.exec(lines[i])![1].trim())); i += 1; }
      blocks.push({ t: kind, items });
      continue;
    }

    const parts: string[] = [];
    while (
      i < lines.length && lines[i].trim() &&
      !/^(#{1,4})\s/.test(lines[i]) && !lines[i].startsWith('>') &&
      !/^\s*[-*]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i]) && !lines[i].trim().startsWith('|')
    ) { parts.push(lines[i].trim()); i += 1; }
    blocks.push({ t: 'p', v: parseInline(parts.join(' ')) });
  }
  return blocks;
}
