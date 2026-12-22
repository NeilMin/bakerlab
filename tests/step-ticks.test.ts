import { describe, it, expect } from 'vitest';
import { loadTicks, saveTicks, stepsFingerprint } from '../src/lib/step-ticks';
import { memStorage } from './helpers/mem-storage';

describe('step ticks storage', () => {
  it('round trip', () => {
    const s = memStorage();
    saveTicks(s, 'r1', 'fp', new Set([2, 0]));
    expect(s.m.get('bakerlab:ticks:r1')).toBe('{"fp":"fp","done":[0,2]}');
    expect([...loadTicks(s, 'r1', 'fp')]).toEqual([0, 2]);
  });
  it('stale fingerprint gives nothing', () => {
    const s = memStorage();
    saveTicks(s, 'r1', 'old', new Set([1]));
    expect(loadTicks(s, 'r1', 'new').size).toBe(0);
  });
  it('empty set removes the key', () => {
    const s = memStorage();
    saveTicks(s, 'r1', 'fp', new Set([1]));
    saveTicks(s, 'r1', 'fp', new Set());
    expect(s.m.has('bakerlab:ticks:r1')).toBe(false);
  });
  it('survives broken storage', () => {
    const boom = () => {
      throw new Error('x');
    };
    const bad = { getItem: boom, setItem: boom, removeItem: boom };
    expect(loadTicks(bad, 'r1', 'fp').size).toBe(0);
    expect(() => saveTicks(bad, 'r1', 'fp', new Set([1]))).not.toThrow();
    expect(loadTicks(null, 'r1', 'fp').size).toBe(0);
    expect(() => saveTicks(null, 'r1', 'fp', new Set([1]))).not.toThrow();
    const s = memStorage();
    s.m.set('bakerlab:ticks:r1', 'not json');
    expect(loadTicks(s, 'r1', 'fp').size).toBe(0);
  });
  it('fingerprint changes when a step changes', () => {
    expect(stepsFingerprint(['a', 'b'])).toBe(stepsFingerprint(['a', 'b']));
    expect(stepsFingerprint(['a', 'b'])).not.toBe(stepsFingerprint(['a', 'c']));
    expect(stepsFingerprint(['ab'])).not.toBe(stepsFingerprint(['a', 'b']));
  });
});
