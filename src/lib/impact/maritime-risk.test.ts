import { describe, expect, it } from 'vitest';
import { scoreMaritimeExposure } from './maritime-risk';

describe('maritime exposure score', () => {
  it('calculates bounded score and explains each contribution', () => {
    const result = scoreMaritimeExposure({ id: 'mumbai', name: 'Mumbai', kind: 'port', closureReported: true, conflictEvents: 2, waitingVessels: 3, nearbyVessels: 40 });
    expect(result.score).toBe(100);
    expect(result.level).toBe('high');
    expect(result.reasons.length).toBe(4);
  });
  it('returns unavailable rather than inventing a score when no inputs exist', () => {
    const result = scoreMaritimeExposure({ id: 'lane', name: 'Lane', kind: 'lane' });
    expect(result.score).toBeNull();
    expect(result.level).toBe('unavailable');
  });
  it('clamps negative and excessive inputs', () => {
    expect(scoreMaritimeExposure({ id: 'a', name: 'A', kind: 'lane', waitingVessels: -3, conflictEvents: 100 }).score).toBe(30);
  });
});
