import type { TimerEffects } from './timers';

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };
type LegacyWindow = Window & { webkitAudioContext?: typeof AudioContext };

/** 真浏览器里的提示音、振动和屏幕常亮。哪个不支持就跳过，计时器照常工作。 */
export function browserTimerEffects(): TimerEffects {
  let ctx: AudioContext | null = null;
  let lock: WakeLockSentinel | null = null;
  let wantAwake = false;
  let requesting = false;

  async function requestLock() {
    if (requesting) return;
    requesting = true;
    try {
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || lock) return;
      const sentinel = await navigator.wakeLock.request('screen');
      // 等待期间计时器可能已经取消，或者已经有一个常亮了：多余的马上释放
      if (!wantAwake || lock) {
        await sentinel.release();
        return;
      }
      lock = sentinel;
      sentinel.addEventListener('release', () => {
        if (lock === sentinel) lock = null;
      });
    } catch {
      lock = null;
    } finally {
      requesting = false;
    }
  }

  // 切到别的页面时浏览器会自动释放常亮，回来时如果还有计时器在走就重新申请
  document.addEventListener('visibilitychange', () => {
    if (wantAwake && document.visibilityState === 'visible') void requestLock();
  });

  return {
    prime() {
      try {
        if (!ctx) {
          // Safari：让提示音在静音模式下也能响
          const session = (navigator as AudioSessionNavigator).audioSession;
          if (session) session.type = 'playback';
          const AC = window.AudioContext ?? (window as LegacyWindow).webkitAudioContext;
          if (AC) ctx = new AC();
        }
        void ctx?.resume();
      } catch {
        ctx = null;
      }
    },
    ding() {
      try {
        if (ctx) {
          // iPhone 切到后台再回来，声音会被暂停，响之前先恢复
          void ctx.resume().catch(() => {});
          const t0 = ctx.currentTime;
          for (const start of [0, 0.25]) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = 880;
            gain.gain.setValueAtTime(0.0001, t0 + start);
            gain.gain.exponentialRampToValueAtTime(0.4, t0 + start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + 0.15);
            osc.connect(gain).connect(ctx.destination);
            osc.start(t0 + start);
            osc.stop(t0 + start + 0.16);
          }
        }
        if ('vibrate' in navigator) navigator.vibrate([200, 100, 200]);
      } catch {
        // 不支持就算了
      }
    },
    keepAwake(on) {
      wantAwake = on;
      if (on) {
        void requestLock();
      } else if (lock) {
        const sentinel = lock;
        lock = null;
        sentinel.release().catch(() => {});
      }
    },
  };
}
