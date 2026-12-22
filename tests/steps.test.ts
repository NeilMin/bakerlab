// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest';
import { initSteps } from '../src/scripts/steps';
import { memStorage } from './helpers/mem-storage';

const KEY = 'bakerlab:ticks:r1';

// 按 Steps.astro 的标记约定拼最小 DOM
function mount(): HTMLElement {
  const root = document.createElement('main');
  root.dataset.recipeId = 'r1';
  root.dataset.stepsFp = 'fp';
  root.innerHTML = `
    <section data-steps>
      <div><h2>步骤</h2><button type="button" data-ticks-clear hidden>清空打勾</button></div>
      <ol>
        <li data-step="0"><button type="button" class="tick" data-tick="0" aria-pressed="false">1</button><span class="step-text">化酵母</span></li>
        <li data-step="1"><button type="button" class="tick" data-tick="1" aria-pressed="false">2</button><span class="step-text">蒸 <button type="button" class="timer" data-timer="900" data-label="15 分钟">15 分钟</button></span></li>
        <li data-step="2"><button type="button" class="tick" data-tick="2" aria-pressed="false">3</button><span class="step-text">出锅</span></li>
      </ol>
    </section>`;
  document.body.replaceChildren(root);
  return root;
}

const li = (root: HTMLElement, i: number) => root.querySelector<HTMLElement>(`li[data-step="${i}"]`)!;
const clear = (root: HTMLElement) => root.querySelector<HTMLButtonElement>('[data-ticks-clear]')!;
const click = (el: Element) => (el as HTMLElement).click();

describe('step checkmarks', () => {
  let root: HTMLElement;
  beforeEach(() => {
    root = mount();
  });

  it('clicking a tick marks the step and saves', () => {
    const s = memStorage();
    initSteps(root, s);
    click(root.querySelector('[data-tick="1"]')!);
    expect(li(root, 1).classList.contains('done')).toBe(true);
    expect(root.querySelector('[data-tick="1"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(clear(root).hidden).toBe(false);
    expect(s.m.get(KEY)).toBe('{"fp":"fp","done":[1]}');
  });

  it('clicking the step text toggles, clicking a timer does not', () => {
    initSteps(root, memStorage());
    click(li(root, 0).querySelector('.step-text')!);
    expect(li(root, 0).classList.contains('done')).toBe(true);
    click(li(root, 0).querySelector('.step-text')!);
    expect(li(root, 0).classList.contains('done')).toBe(false);
    click(li(root, 1).querySelector('.timer')!);
    expect(li(root, 1).classList.contains('done')).toBe(false);
  });

  it('restores saved ticks on load and ignores stale ones', () => {
    const s = memStorage();
    s.m.set(KEY, '{"fp":"fp","done":[2]}');
    initSteps(root, s);
    expect(li(root, 2).classList.contains('done')).toBe(true);
    expect(clear(root).hidden).toBe(false);

    const root2 = mount();
    const s2 = memStorage();
    s2.m.set(KEY, '{"fp":"old","done":[2]}');
    initSteps(root2, s2);
    expect(root2.querySelectorAll('li.done').length).toBe(0);
    expect(clear(root2).hidden).toBe(true);
  });

  it('clear unticks everything', () => {
    const s = memStorage();
    initSteps(root, s);
    click(root.querySelector('[data-tick="0"]')!);
    click(root.querySelector('[data-tick="2"]')!);
    click(clear(root));
    expect(root.querySelectorAll('li.done').length).toBe(0);
    expect(root.querySelector('[data-tick="0"]')!.getAttribute('aria-pressed')).toBe('false');
    expect(clear(root).hidden).toBe(true);
    expect(s.m.has(KEY)).toBe(false);
  });

  it('works without storage', () => {
    initSteps(root, null);
    click(root.querySelector('[data-tick="0"]')!);
    expect(li(root, 0).classList.contains('done')).toBe(true);
  });
});
