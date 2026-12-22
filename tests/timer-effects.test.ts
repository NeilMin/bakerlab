// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { browserTimerEffects } from '../src/scripts/timer-effects';

type FakeSentinel = { released: boolean; release: () => Promise<void>; addEventListener: () => void };

function installWakeLock() {
  const sentinels: FakeSentinel[] = [];
  let pending: (() => void)[] = [];
  const wakeLock = {
    request: vi.fn(
      () =>
        new Promise<FakeSentinel>((resolve) => {
          pending.push(() => {
            const s: FakeSentinel = { released: false, release: async () => void (s.released = true), addEventListener: () => {} };
            sentinels.push(s);
            resolve(s);
          });
        }),
    ),
  };
  Object.defineProperty(navigator, 'wakeLock', { value: wakeLock, configurable: true });
  return {
    sentinels,
    resolveAll() {
      const run = pending;
      pending = [];
      run.forEach((f) => f());
    },
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => {
  delete (navigator as unknown as Record<string, unknown>).wakeLock;
  delete (window as unknown as Record<string, unknown>).AudioContext;
});

describe('browserTimerEffects', () => {
  it('leaves no wake lock held after a quick start, cancel, start, cancel', async () => {
    const wl = installWakeLock();
    const fx = browserTimerEffects();
    fx.keepAwake(true);
    fx.keepAwake(false);
    fx.keepAwake(true);
    wl.resolveAll();
    await flush();
    fx.keepAwake(false);
    await flush();
    expect(wl.sentinels.filter((s) => !s.released)).toHaveLength(0);
  });

  it('resumes the audio before each ding (iPhone suspends it in the background)', () => {
    const resume = vi.fn(async () => {});
    class FakeCtx {
      currentTime = 0;
      destination = {};
      resume = resume;
      createOscillator() {
        return { type: '', frequency: { value: 0 }, connect: (n: unknown) => n, start() {}, stop() {} };
      }
      createGain() {
        return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (n: unknown) => n };
      }
    }
    (window as unknown as Record<string, unknown>).AudioContext = FakeCtx;
    const fx = browserTimerEffects();
    fx.prime();
    resume.mockClear();
    fx.ding();
    expect(resume).toHaveBeenCalledTimes(1);
  });
});
