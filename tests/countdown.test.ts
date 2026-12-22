import { describe, it, expect } from 'vitest';
import { formatRemaining, secondsLeft } from '../src/lib/countdown';

describe('countdown', () => {
  it('secondsLeft', () => {
    expect(secondsLeft(10_000, 0)).toBe(10);
    expect(secondsLeft(10_000, 9_001)).toBe(1);
    expect(secondsLeft(10_000, 10_000)).toBe(0);
    expect(secondsLeft(10_000, 12_000)).toBe(0);
  });
  it('formatRemaining', () => {
    expect(formatRemaining(900)).toBe('15:00');
    expect(formatRemaining(59)).toBe('0:59');
    expect(formatRemaining(0)).toBe('0:00');
    expect(formatRemaining(3600)).toBe('1:00:00');
    expect(formatRemaining(5400)).toBe('1:30:00');
  });
});
