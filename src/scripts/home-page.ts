import { formatGrams } from '../lib/format';
import { searchRecipes } from '../lib/search';
import type { IndexEntry } from '../lib/search';

export function initHomePage(root: HTMLElement): void {
  const index = JSON.parse(root.querySelector('#search-index')!.textContent!) as IndexEntry[];
  const input = root.querySelector<HTMLInputElement>('[data-search]')!;
  const results = root.querySelector<HTMLElement>('[data-results]')!;
  const empty = root.querySelector<HTMLElement>('[data-empty]')!;
  const cards = [...root.querySelectorAll<HTMLElement>('[data-card]')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-chip]')];
  const categoryOf = new Map(cards.map((c) => [c.dataset.id!, c.dataset.category!]));
  let category = '全部';

  const inCategory = (id: string) => category === '全部' || categoryOf.get(id) === category;

  function render() {
    const raw = input.value.trim();
    const { query, titleHits, ingredientHits } = searchRecipes(index, raw);
    const hits = ingredientHits.filter((h) => inCategory(h.id));
    const matched = new Set([...titleHits.map((e) => e.id), ...hits.map((h) => h.id)]);

    let shown = 0;
    for (const card of cards) {
      const id = card.dataset.id!;
      const visible = inCategory(id) && (query === '' || matched.has(id));
      card.hidden = !visible;
      if (visible) shown++;
    }
    for (const chip of chips) {
      const on = chip.dataset.chip === category;
      chip.classList.toggle('on', on);
      chip.setAttribute('aria-pressed', String(on));
    }

    results.replaceChildren();
    if (hits.length > 0) {
      const h = document.createElement('h2');
      h.textContent = `用到『${raw}』的食谱（${new Set(hits.map((x) => x.id)).size}）`;
      const list = document.createElement('ul');
      for (const hit of hits) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = hit.href;
        const title = document.createElement('span');
        title.className = 'hit-title';
        title.textContent = hit.title;
        const detail = document.createElement('span');
        detail.className = 'hit-detail';
        detail.textContent =
          hit.grams === null ? `${hit.ingredientName} 用量见食谱` : `${hit.ingredientName} 用 ${formatGrams(hit.grams)}g`;
        a.append(title, detail);
        li.append(a);
        list.append(li);
      }
      results.append(h, list);
    }
    results.hidden = hits.length === 0;

    empty.hidden = shown > 0;
    if (shown === 0) empty.textContent = query ? `没有找到"${raw}"相关的食谱` : '没有这个种类的食谱';
  }

  input.addEventListener('input', render);
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      category = chip.dataset.chip!;
      render();
    });
  }
  render();
}
