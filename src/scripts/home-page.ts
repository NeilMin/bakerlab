import { formatGrams } from '../lib/format';
import { searchRecipes } from '../lib/search';
import type { IndexEntry } from '../lib/search';
import { MESSAGES } from '../i18n/ui';

export function initHomePage(root: HTMLElement): void {
  const lang = root.dataset.lang === 'en' ? 'en' : 'zh';
  const t = MESSAGES[lang];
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
    const { query, titleHits, ingredientHits } = searchRecipes(index, raw, lang);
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
      h.textContent = t.resultsHeading(raw, new Set(hits.map((x) => x.id)).size);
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
          hit.grams === null ? t.hitSeeRecipe(hit.ingredientName) : t.hitGrams(hit.ingredientName, formatGrams(hit.grams));
        a.append(title, detail);
        li.append(a);
        list.append(li);
      }
      results.append(h, list);
    }
    results.hidden = hits.length === 0;

    empty.hidden = shown > 0;
    if (shown === 0) empty.textContent = query ? t.noResults(raw) : t.noCategory;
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
