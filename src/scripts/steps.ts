import { loadTicks, saveTicks } from '../lib/step-ticks';

type TickStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** 取浏览器的 localStorage；隐私模式等情况下拿不到就返回 null。 */
export function safeLocalStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** 点一下步骤（编号圆圈或文字）就打勾/取消，记在这台设备上。点计时器不算。 */
export function initSteps(root: HTMLElement, storage: TickStorage | null): void {
  const section = root.querySelector<HTMLElement>('[data-steps]');
  if (!section) return;
  const id = root.dataset.recipeId ?? '';
  const fp = root.dataset.stepsFp ?? '';
  const clear = section.querySelector<HTMLButtonElement>('[data-ticks-clear]');
  const ticks = loadTicks(storage, id, fp);

  function paint() {
    for (const li of section!.querySelectorAll<HTMLElement>('li[data-step]')) {
      const done = ticks.has(Number(li.dataset.step));
      li.classList.toggle('done', done);
      li.querySelector('[data-tick]')?.setAttribute('aria-pressed', String(done));
    }
    if (clear) clear.hidden = ticks.size === 0;
  }

  section.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('.timer')) return;
    if (clear && target.closest('[data-ticks-clear]')) {
      ticks.clear();
    } else {
      const li = target.closest<HTMLElement>('li[data-step]');
      if (!li || !(target.closest('[data-tick]') || target.closest('.step-text'))) return;
      const n = Number(li.dataset.step);
      if (ticks.has(n)) ticks.delete(n);
      else ticks.add(n);
    }
    saveTicks(storage, id, fp, ticks);
    paint();
  });

  paint();
}
