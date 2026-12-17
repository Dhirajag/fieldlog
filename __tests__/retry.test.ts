import { getRetryDelayMs } from '../src/utils/retry';

describe('getRetryDelayMs', () => {
  it('uses capped exponential backoff', () => {
    expect(getRetryDelayMs(1)).toBe(5000);
    expect(getRetryDelayMs(2)).toBe(10000);
    expect(getRetryDelayMs(3)).toBe(20000);
    expect(getRetryDelayMs(5)).toBe(80000);
    expect(getRetryDelayMs(20)).toBe(300000);
  });

  it('returns zero for the initial attempt', () => {
    expect(getRetryDelayMs(0)).toBe(0);
  });
});
