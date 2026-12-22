import { MESSAGES, type Lang } from '../i18n/ui';
import { formatRemaining, secondsLeft } from '../lib/countdown';

/** 计时器用到的浏览器功能，测试时可以换成假的。 */
export interface TimerEffects {
  /** 在点击里调用：准备好提示音（浏览器要求声音由点击触发）。 */
  prime(): void;
  /** 到点时响一声（能振动就振动）。 */
  ding(): void;
  /** 有计时器在走时保持屏幕常亮。 */
  keepAwake(on: boolean): void;
}

/** 超过 2 小时的计时器（比如冷藏 12 小时）不让屏幕一直亮着。 */
const MAX_AWAKE_SECONDS = 2 * 60 * 60;

/** 步骤里的时长按钮：点一下开始倒计时，再点取消；到点显示"时间到"并响一声。 */
export function initTimers(root: HTMLElement, lang: Lang, effects: TimerEffects, now: () => number = () => Date.now()): void {
  const m = MESSAGES[lang];
  const live = root.querySelector<HTMLElement>('[data-timer-live]');
  // 按"到点时刻"计时：切到后台再回来，剩余时间也是准的
  const deadlines = new Map<HTMLElement, number>();
  const awake = new Set<HTMLElement>();
  let interval: ReturnType<typeof setInterval> | null = null;

  function setIdle(t: HTMLElement) {
    t.classList.remove('run', 'done');
    t.setAttribute('aria-pressed', 'false');
    t.textContent = t.dataset.label ?? '';
    t.setAttribute('aria-label', m.ariaTimer(t.dataset.label ?? ''));
  }

  /** 这个计时器不再走了（到点或取消）：需要时关掉常亮和每秒刷新。 */
  function release(t: HTMLElement) {
    deadlines.delete(t);
    if (awake.delete(t) && awake.size === 0) effects.keepAwake(false);
    if (deadlines.size === 0 && interval !== null) {
      clearInterval(interval);
      interval = null;
    }
  }

  function refresh() {
    for (const [t, deadline] of deadlines) {
      const left = secondsLeft(deadline, now());
      const label = t.dataset.label ?? '';
      if (left > 0) {
        t.textContent = formatRemaining(left);
        t.setAttribute('aria-label', m.ariaTimerRunning(label, t.textContent));
        continue;
      }
      release(t);
      t.classList.remove('run');
      t.classList.add('done');
      t.setAttribute('aria-pressed', 'false');
      t.textContent = m.timerDone;
      t.setAttribute('aria-label', m.ariaTimerDone(label));
      if (live) live.textContent = m.ariaTimerDone(label);
      effects.ding();
    }
  }

  root.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('.timer[data-timer]');
    if (!t || !root.contains(t)) return;
    if (deadlines.has(t)) {
      release(t);
      setIdle(t);
      return;
    }
    if (t.classList.contains('done')) {
      setIdle(t);
      return;
    }
    effects.prime();
    const seconds = Number(t.dataset.timer);
    deadlines.set(t, now() + seconds * 1000);
    t.classList.add('run');
    t.setAttribute('aria-pressed', 'true');
    if (seconds <= MAX_AWAKE_SECONDS) {
      awake.add(t);
      if (awake.size === 1) effects.keepAwake(true);
    }
    if (interval === null) interval = setInterval(refresh, 1000);
    refresh();
  });

  document.addEventListener('visibilitychange', refresh);
}
