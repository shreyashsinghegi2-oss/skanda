import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inlineText, parseInline, parseMarkdown, slugify } from './markdown-lite';

describe('slugify', () => {
  it('makes fragment ids', () => {
    expect(slugify('5.1 Design principles')).toBe('5-1-design-principles');
    expect(slugify('Appendix B. Glossary')).toBe('appendix-b-glossary');
  });
});

describe('parseInline', () => {
  it('reads bold, italic and code', () => {
    expect(parseInline('a **b** *c* `d`')).toEqual([
      { t: 'text', v: 'a ' }, { t: 'strong', v: [{ t: 'text', v: 'b' }] }, { t: 'text', v: ' ' },
      { t: 'em', v: [{ t: 'text', v: 'c' }] }, { t: 'text', v: ' ' }, { t: 'code', v: 'd' },
    ]);
  });
  it('keeps unmatched markers as text', () => {
    expect(inlineText(parseInline('2 * 3 and `x'))).toBe('2 * 3 and `x');
  });
  it('reads http(s) links and leaves other schemes as text', () => {
    expect(parseInline('see [the **code**](https://example.test/a)')).toEqual([
      { t: 'text', v: 'see ' },
      { t: 'link', href: 'https://example.test/a', v: [{ t: 'text', v: 'the ' }, { t: 'strong', v: [{ t: 'text', v: 'code' }] }] },
    ]);
    expect(parseInline('[x](javascript:alert(1))')).toEqual([{ t: 'text', v: '[x](javascript:alert(1))' }]);
  });
  it('never produces markup from HTML-looking text', () => {
    expect(parseInline('<script>x</script>')).toEqual([{ t: 'text', v: '<script>x</script>' }]);
  });
});

describe('parseMarkdown', () => {
  it('parses headings with unique ids, paragraphs, lists, quotes and tables', () => {
    const md = '# Title\n\n> quoted\n> more\n\nline one\nline two\n\n- a\n- b\n\n1. x\n2. y\n\n| A | B |\n| --- | --- |\n| 1 | **2** |\n\n## Title';
    const b = parseMarkdown(md);
    expect(b.map(x => x.t)).toEqual(['h', 'quote', 'p', 'ul', 'ol', 'table', 'h']);
    expect(b[0]).toMatchObject({ level: 1, id: 'title' });
    expect(b[6]).toMatchObject({ level: 2, id: 'title-2' });
    expect(inlineText((b[2] as Extract<typeof b[number], { t: 'p' }>).v)).toBe('line one line two');
    const t = b[5] as Extract<typeof b[number], { t: 'table' }>;
    expect(t.head.map(inlineText)).toEqual(['A', 'B']);
    expect(t.rows[0][1]).toEqual([{ t: 'strong', v: [{ t: 'text', v: '2' }] }]);
  });

  it('parses the research paper into its numbered sections', () => {
    const src = readFileSync(join(__dirname, '../../docs/RESEARCH_PAPER.md'), 'utf8');
    const heads = parseMarkdown(src).filter(b => b.t === 'h' && b.level === 2).map(b => inlineText((b as Extract<typeof b, { t: 'h' }>).v));
    expect(heads.slice(0, 2)).toEqual(['Abstract', '1. Introduction']);
    expect(heads).toContain('8. Ethics, privacy and responsible use');
    expect(heads).toContain('References');
  });
});
