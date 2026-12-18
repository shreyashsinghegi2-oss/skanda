import { describe, expect, it } from 'vitest';
import { assessCropWeatherRisk } from './crop-risk';

describe('crop weather exposure', () => {
  it('scores supplied weather thresholds transparently', () => {
    const result = assessCropWeatherRisk({ district: 'Pune', rainfallMm: 120, windKph: 65, cloudCoverPct: 95, crop: 'onion' });
    expect(result.score).toBe(90);
    expect(result.level).toBe('high');
    expect(result.factors).toHaveLength(3);
    expect(result.limitation).toContain('not a crop-loss');
  });
  it('returns unavailable when all weather inputs are absent', () => {
    expect(assessCropWeatherRisk({ district: 'Pune' }).score).toBeNull();
  });
});
