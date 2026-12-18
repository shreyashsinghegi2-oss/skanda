import { describe, expect, it } from 'vitest';
import { getLayerExplanation, supportedExplanationLayers } from './layer-explanations';

describe('layer explanations', () => {
  it('provides what, why and limits in all supported languages', () => {
    for (const layer of supportedExplanationLayers()) {
      for (const locale of ['en', 'hi', 'mr'] as const) {
        const copy = getLayerExplanation(layer, locale);
        expect(copy?.what.length).toBeGreaterThan(0);
        expect(copy?.why.length).toBeGreaterThan(0);
        expect(copy?.limits.length).toBeGreaterThan(0);
      }
    }
  });
  it('returns null for unknown layers', () => {
    expect(getLayerExplanation('unknown')).toBeNull();
  });
});
