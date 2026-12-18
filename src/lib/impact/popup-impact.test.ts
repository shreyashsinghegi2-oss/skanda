import { describe, expect, it } from 'vitest';
import { buildPopupImpact, escapePopupText, renderPopupImpact } from './popup-impact';

describe('popup impact adapter', () => {
  it('adds a translated Who is affected section for known events', () => {
    const section = buildPopupImpact({ kind: 'cyclone', title: 'Cyclone' }, 'hi');
    expect(section?.heading).toBe('कौन प्रभावित है');
    expect(section?.impact.label).toBe('curated rule, not a forecast');
  });

  it('does not guess for unknown event types', () => {
    expect(buildPopupImpact({ kind: 'unknown hazard' })).toBeNull();
  });

  it('renders impact categories and transparent label', () => {
    const section = buildPopupImpact({ kind: 'port_closure' });
    expect(section).not.toBeNull();
    const html = renderPopupImpact(section!);
    expect(html).toContain('Who is affected');
    expect(html).toContain('Exposed sectors');
    expect(html).toContain('curated rule, not a forecast');
  });

  it('escapes untrusted text in popup content', () => {
    expect(escapePopupText('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;');
    const html = renderPopupImpact(buildPopupImpact({ kind: 'fire', title: '<script>' })!);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
