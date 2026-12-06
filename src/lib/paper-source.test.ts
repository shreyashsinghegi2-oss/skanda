import { describe, expect, it } from 'vitest';
import { inlineText } from './markdown-lite';
import { loadPaper } from './paper-source';

describe('loadPaper', () => {
  const paper = loadPaper();
  it('reads the title, abstract and contents of docs/RESEARCH_PAPER.md', () => {
    expect(paper.title).toMatch(/^SKANDA/);
    expect(paper.abstract.length).toBeGreaterThan(0);
    expect(paper.abstract.every(b => b.t !== 'h')).toBe(true);
    expect(paper.abstract[0].t === 'p' && inlineText(paper.abstract[0].v)).toMatch(/SKANDA/);
    expect(paper.toc[0].text).toBe('Abstract');
    expect(paper.toc.map(t => t.text)).toContain('References');
  });
});
