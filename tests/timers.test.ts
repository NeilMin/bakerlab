// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { initTimers, type TimerEffects } from '../src/scripts/timers';

function mount(): HTMLElement {
  const root = document.createElement('main');
  root.innerHTML = `
    <button type="button" class="timer" data-timer="900" data-label="15 分钟" aria-label="开始 15 分钟倒计时">15 分钟</button>
    <button type="button" class="timer" data-timer="300" data-label="5 分钟" aria-label="开始 5 分钟倒计时">5 分钟</button>
    <button type="button" class="timer" data-timer="43200" data-label="12–24 小时" aria-label="开始 12–24 小时倒计时">12–24 小时</button>
    <span data-timer-live aria-live="polite"></span>`;
  document.body.replaceChildren(root);
  return root;
}

function fakeEffects() {
  return { prime: vi.fn(), ding: vi.fn(), keepAwake: vi.fn() } satisfies TimerEffects;
}

describe('step timers', () => {
  let root: HTMLElement;
  let fx: ReturnType<typeof fakeEffects>;
  let t15: HTMLButtonElement;
  let t5: HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    root = mount();
    fx = fakeEffects();
    [t15, t5] = [...root.querySelectorAll<HTMLButtonElement>('.timer')];
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts, counts down and keeps the screen awake', () => {
    initTimers(root, 'zh', fx);
    t15.click();
    expect(t15.textContent).toBe('15:00');
    expect(t15.classList.contains('run')).toBe(true);
    expect(t15.getAttribute('aria-pressed')).toBe('true');
    expect(fx.prime).toHaveBeenCalledTimes(1);
    expect(fx.keepAwake).toHaveBeenCalledTimes(1);
    expect(fx.keepAwake).toHaveBeenLastCalledWith(true);
    vi.advanceTimersByTime(1000);
    expect(t15.textContent).toBe('14:59');
  });

  it('finishes once with a ding', () => {
    initTimers(root, 'zh', fx);
    t15.click();
    vi.advanceTimersByTime(900_000);
    expect(t15.textContent).toBe('时间到');
    expect(t15.classList.contains('done')).toBe(true);
    expect(t15.classList.contains('run')).toBe(false);
    expect(fx.ding).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(10_000);
    expect(fx.ding).toHaveBeenCalledTimes(1);
    expect(fx.keepAwake).toHaveBeenLastCalledWith(false);
  });

  it('cancel restores the label', () => {
    initTimers(root, 'zh', fx);
    t15.click();
    t15.click();
    expect(t15.textContent).toBe('15 分钟');
    expect(t15.classList.contains('run')).toBe(false);
    expect(t15.getAttribute('aria-pressed')).toBe('false');
    expect(fx.keepAwake).toHaveBeenLastCalledWith(false);
  });

  it('clicking a finished timer resets it', () => {
    initTimers(root, 'zh', fx);
    t5.click();
    vi.advanceTimersByTime(300_000);
    t5.click();
    expect(t5.textContent).toBe('5 分钟');
    expect(t5.classList.contains('done')).toBe(false);
  });

  it('keeps awake until the last timer stops', () => {
    initTimers(root, 'zh', fx);
    t15.click();
    t5.click();
    expect(fx.keepAwake.mock.calls).toEqual([[true]]);
    t15.click();
    expect(fx.keepAwake.mock.calls).toEqual([[true]]);
    t5.click();
    expect(fx.keepAwake.mock.calls).toEqual([[true], [false]]);
  });

  it('catches up after the tab was hidden', () => {
    initTimers(root, 'zh', fx);
    t5.click();
    vi.setSystemTime(400_000);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(t5.textContent).toBe('时间到');
    expect(fx.ding).toHaveBeenCalledTimes(1);
  });

  it('aria labels follow the state and the finish is announced', () => {
    initTimers(root, 'zh', fx);
    const live = root.querySelector('[data-timer-live]')!;
    t15.click();
    expect(t15.getAttribute('aria-label')).toBe('15 分钟倒计时，还剩 15:00');
    vi.advanceTimersByTime(1000);
    expect(t15.getAttribute('aria-label')).toBe('15 分钟倒计时，还剩 14:59');
    vi.advanceTimersByTime(899_000);
    expect(t15.getAttribute('aria-label')).toBe('15 分钟倒计时：时间到');
    expect(live.textContent).toBe('15 分钟倒计时：时间到');
    t15.click();
    expect(t15.getAttribute('aria-label')).toBe('开始 15 分钟倒计时');
  });

  it('timers longer than 2 hours do not keep the screen awake', () => {
    initTimers(root, 'zh', fx);
    const long = root.querySelectorAll<HTMLButtonElement>('.timer')[2];
    long.click();
    expect(long.classList.contains('run')).toBe(true);
    expect(fx.keepAwake).not.toHaveBeenCalled();
    t5.click();
    expect(fx.keepAwake.mock.calls).toEqual([[true]]);
    t5.click();
    expect(fx.keepAwake.mock.calls).toEqual([[true], [false]]);
    expect(long.classList.contains('run')).toBe(true);
    vi.advanceTimersByTime(1000);
    expect(long.textContent).toBe('11:59:59');
  });

  it('English label', () => {
    initTimers(root, 'en', fx);
    t5.click();
    vi.advanceTimersByTime(300_000);
    expect(t5.textContent).toBe("Time's up");
  });
});
