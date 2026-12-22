# 烘焙笔记本改版 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 BakerLab 的首页、食谱页和 404 页换成"桌上的烘焙笔记"风格，并加上抽走纸张翻页、照片显影、便利贴、步骤打勾、步骤计时器、数字跳动、分类胶带颜色。

**Architecture:** 保留现有 Astro 组件和 `src/lib/` 的全部计算逻辑。样式拆成 4 个 CSS 文件。新逻辑（时长识别、倒计时格式、打勾存储）写成 `src/lib/` 里有测试的纯函数；页面行为（打勾、计时器）写成 `src/scripts/` 里可注入依赖的初始化函数，用 happy-dom 测试。翻页只用 CSS 的跨页面 View Transitions，不写 JS。

**Tech Stack:** Astro 7.4.12、TypeScript、Vitest 5 + happy-dom、`@fontsource` 自托管字体、CSS View Transitions。

**Spec:** `docs/superpowers/specs/2026-12-21-notebook-redesign-design.md`（视觉参考：`.superpowers/brainstorm/61094-1797917791/content/` 里的 `notebook-background.html` 方案 3、`page-turn.html` 方案 ②、`recipe-page.html`）

## Global Constraints

- 在 `notebook-redesign` 分支上做，每个任务结束都要 `npm run ci` 通过后提交；**不推送**（推送会上线，要用户同意）。
- 字体包用精确版本（和 `package.json` 现有写法一样，不加 `^`）：`@fontsource/long-cang` 5.3.1、`@fontsource/caveat` 5.3.1、`@fontsource/noto-serif-sc` 5.3.2。不连 Google Fonts。
- CSS 和 `<style>` 里不能有中文（`tests/css-cjk.test.ts`）；按分类上色一律用 `data-cat` 的英文代号。
- 英文页面不能有可见中文（`scripts/check-dist.ts`）；所有界面文字放 `src/i18n/ui.ts`，中英文都写。
- 输入框字号 ≥ 16px。
- 手写体只用于：网站名、食谱标题、分组标题、区块标题（步骤、小贴士、烘烤/蒸制）、返回链接、拍立得下的食谱名。中文页用 Long Cang，英文页用 Caveat；网站名 "BakerLab" 两种语言都用 Caveat。其他文字（包括所有数字、换算提示）用 Noto Serif SC，数字开 `font-variant-numeric: tabular-nums`。正文 15–16px。
- 颜色：桌面 `#d8c3a0`（叠 SVG 噪点纹理，参考样稿的 `.desk`）、纸 `#fffbf3`、下层纸 `#efe5d3`、文字 `#3d2b1f`、次要 `#8a7462`、强调 `#c8643b`、深强调 `#b0563d`、绿 `#7d9a6c`、黄 `#f2c94c`、莓果 `#c0566e`；标签底：绿 `#e2ebd7`、黄 `#fbeec0`、莓果 `#f6dae0`、桃 `#fbe0cf`；便利贴 `#fbe9a0`；计时器底 `#dcefe3`、字 `#3d6b51`。
- 分类胶带色：`cake` `#f3b9c4`、`cookies` `#f2c94c`、`bread` `#e3c27d`、`other` `#9db88d`（画成半透明斜条纹，像样稿的 `.tape`）。
- 首页 ≥720px 一行 3 张、以下 2 张；纸最宽 960px。食谱页 ≥860px 两栏（左栏 320px），纸最宽 1040px。手机上纸四周留 8–10px 桌面。
- 保留这些钩子：`data-recipe-root`、`#recipe-data`、`data-row`、`data-have-key`、`data-out`、`data-out-sub`、`data-target`、`data-status`、`data-equivalent`、`data-warning`、`data-reset`、`data-home-root`、`#search-index`、`data-search`、`data-chip`、`data-card`、`data-id`、`data-category`、`data-results`、`data-empty`。
- 系统"减少动态效果"开启时：没有翻页、显影、跳动、弹性悬停；打勾和计时器照常。

## Review Focus

1. **没有照片、没有小贴士、上下火、圆模的食谱**（两个 `example-*` 草稿就是这样）在电脑和手机上都要排得整齐，不留空洞 → Task 11 用草稿构建截图检查。
2. **浏览器存储不可用**（隐私模式下 `localStorage` 抛错或为 null）→ 打勾照常能点，不报错 → Task 4、Task 7 的测试。
3. **计时器在切到后台或锁屏期间到点** → 回来时立刻显示"时间到"、只响一次、释放屏幕常亮 → Task 8 的测试。
4. **390px 宽手机上最长的英文文字** → 任何页面都不能出现左右滚动 → Task 11 的溢出检查。
5. **在中文页打的勾，在同一食谱的英文页也要在** → 两种语言页面的 `data-steps-fp` 必须相同 → Task 6 的验证步骤。

---

### Task 1: 字体、设计变量、桌面和纸

**Files:**
- Modify: `package.json`、`package-lock.json`（`npm install --save-exact` 三个字体包）
- Create: `src/styles/base.css`（设计变量、字体变量、`body` 桌面、`.sheet` 纸、通用排版、输入框、`.topbar`、`.lang-switch`、`.back`）
- Create: `src/styles/home.css`、`src/styles/recipe.css`、`src/styles/motion.css`（本任务先把 `global.css` 里对应的旧规则原样搬过去，让页面不坏）
- Delete: `src/styles/global.css`
- Modify: `src/layouts/Base.astro`（引入字体 CSS 和 4 个样式文件）
- Modify: `tests/css-cjk.test.ts`（"finds the stylesheet" 改成检查 `base.css`）

**Interfaces:**
- Produces（CSS 变量，后面所有任务用）：`--desk --paper --paper-under --ink --muted --accent --accent-deep --sage --butter --berry --tag-sage --tag-butter --tag-berry --tag-peach --sticky --timer-bg --timer-ink`；字体变量 `--hand`（`:root` 为 `'Long Cang', cursive`，`html[lang="en"]` 为 `'Caveat', cursive`）、`--brand-font`（`'Caveat', cursive`）、`--body`（`'Noto Serif SC', serif`）。
- Produces（类名）：`.sheet` = 纸（纸色、圆角 4px、阴影，`::before` 画下面叠着、转约 1° 的那一页）。

- [ ] **Step 1: 安装字体包**

Run: `npm install --save-exact @fontsource/long-cang@5.3.1 @fontsource/caveat@5.3.1 @fontsource/noto-serif-sc@5.3.2`
Expected: `package.json` 的 dependencies 出现三行精确版本。

- [ ] **Step 2: 改 `tests/css-cjk.test.ts`，让它找 `base.css`**

`it('finds the stylesheet', ...)` 里的 `'global.css'` 改成 `'base.css'`。

- [ ] **Step 3: 跑测试，确认失败**

Run: `npx vitest run tests/css-cjk.test.ts`
Expected: FAIL（"finds the stylesheet" 找不到 base.css）

- [ ] **Step 4: 拆分样式并写 `base.css`**

`Base.astro` 引入顺序：`@fontsource/long-cang/400.css`、`@fontsource/caveat/600.css`、`@fontsource/noto-serif-sc/400.css`、`@fontsource/noto-serif-sc/700.css`，然后 `base.css`、`home.css`、`recipe.css`、`motion.css`。`base.css` 按 Global Constraints 写变量和桌面/纸，`body` 字号 15px、行高 1.6。

- [ ] **Step 5: 验证**

Run: `npm run ci`
Expected: 全部通过；`dist/_astro/` 里出现字体文件（`ls dist/_astro | grep -c woff2` 大于 0）。

- [ ] **Step 6: 提交**

```bash
git add -A package.json package-lock.json src/styles src/layouts/Base.astro tests/css-cjk.test.ts
git commit -m "Self-hosted fonts, design tokens, desk and paper base styles"
```

---

### Task 2: 分类代号和新的界面文字

**Files:**
- Create: `src/lib/category.ts`
- Modify: `src/i18n/ui.ts`
- Test: `tests/category.test.ts`（新建）、`tests/i18n.test.ts`

**Interfaces:**
- Produces: `export type CategoryKey = 'cake' | 'bread' | 'cookies' | 'other'`；`export const CATEGORY_KEY: Record<Category, CategoryKey>`（蛋糕→cake、吐司→bread、饼干→cookies、其他→other）。
- Produces（`Messages` 新键）：`brandSub: string`、`stamp: string`、`clearTicks: string`、`timerDone: string`、`ariaTick: (n: number) => string`、`ariaTimer: (label: string) => string`；`notes` 改值。

- [ ] **Step 1: 写失败的测试**

```ts
// tests/category.test.ts
it('every category has an ASCII key', () => {
  for (const c of CATEGORIES) expect(CATEGORY_KEY[c]).toMatch(/^[a-z]+$/);
  expect(CATEGORY_KEY['饼干']).toBe('cookies');
});
// tests/i18n.test.ts 增加
it('notebook redesign strings', () => {
  expect(MESSAGES.zh.notes).toBe('小贴士'); expect(MESSAGES.en.notes).toBe('Tips');
  expect(MESSAGES.zh.brandSub).toBe('烘焙笔记'); expect(MESSAGES.en.brandSub).toBe('baking notes');
  expect(MESSAGES.zh.stamp).toBe('做成功'); expect(MESSAGES.en.stamp).toBe('Tried & true');
  expect(MESSAGES.zh.clearTicks).toBe('清空打勾'); expect(MESSAGES.en.clearTicks).toBe('Clear checks');
  expect(MESSAGES.zh.timerDone).toBe('时间到'); expect(MESSAGES.en.timerDone).toBe("Time's up");
  expect(MESSAGES.zh.ariaTick(3)).toBe('第 3 步做完了'); expect(MESSAGES.en.ariaTick(3)).toBe('Step 3 done');
  expect(MESSAGES.zh.ariaTimer('15 分钟')).toBe('开始 15 分钟倒计时'); expect(MESSAGES.en.ariaTimer('15 min')).toBe('Start a 15 min timer');
});
```

- [ ] **Step 2: 跑测试，确认失败**

Run: `npx vitest run tests/category.test.ts tests/i18n.test.ts`
Expected: FAIL（模块不存在 / 值不对）

- [ ] **Step 3: 实现 `src/lib/category.ts` 和 `ui.ts` 新键（值就是测试里的）**

- [ ] **Step 4: 跑测试，确认通过**

Run: `npm run ci`
Expected: 全部通过

- [ ] **Step 5: 提交**

```bash
git add src/lib/category.ts src/i18n/ui.ts tests/category.test.ts tests/i18n.test.ts
git commit -m "Category keys and UI strings for the notebook redesign"
```

---

### Task 3: 识别步骤里的时长、倒计时格式

**Files:**
- Create: `src/lib/durations.ts`、`src/lib/countdown.ts`
- Test: `tests/durations.test.ts`、`tests/countdown.test.ts`

**Interfaces:**
- Produces: `export type StepSegment = { kind: 'text'; text: string } | { kind: 'timer'; text: string; seconds: number }`；`export function splitDurations(text: string, lang: Lang): StepSegment[]`（所有片段的 `text` 拼起来等于原文）。
- Produces: `export function secondsLeft(deadline: number, now: number): number`（`Math.max(0, Math.ceil((deadline - now) / 1000))`）；`export function formatRemaining(seconds: number): string`（不到 3600 秒为 `m:ss`，否则 `h:mm:ss`）。

- [ ] **Step 1: 写失败的测试**

```ts
// tests/durations.test.ts
const timers = (t: string, l: Lang) => splitDurations(t, l).filter((s) => s.kind === 'timer');
it('zh minutes and hours', () => {
  expect(splitDurations('蒸 15 分钟，关火焖 5 分钟', 'zh')).toEqual([
    { kind: 'text', text: '蒸 ' }, { kind: 'timer', text: '15 分钟', seconds: 900 },
    { kind: 'text', text: '，关火焖 ' }, { kind: 'timer', text: '5 分钟', seconds: 300 },
  ]);
  expect(timers('室温发酵 1.5 小时（室温约 24°C 时）', 'zh')).toEqual([{ kind: 'timer', text: '1.5 小时', seconds: 5400 }]);
});
it('ranges use the shorter end', () => {
  expect(timers('二发 20–30 分钟。', 'zh')).toEqual([{ kind: 'timer', text: '20–30 分钟', seconds: 1200 }]);
  expect(timers('bake for 14–16 min', 'en')).toEqual([{ kind: 'timer', text: '14–16 min', seconds: 840 }]);
  expect(timers('chill for 12–24 hours', 'en')[0].seconds).toBe(43200);
});
it('leaves seconds and non-durations alone', () => {
  expect(timers('15–20 秒左右', 'zh')).toEqual([]);
  expect(timers('发到 1.5 倍大', 'zh')).toEqual([]);
  expect(timers('about 75°F (24°C)', 'en')).toEqual([]);
});
it('en minutes and hours', () => {
  expect(timers('rise for 1.5 hours if your kitchen is warm', 'en')[0]).toEqual({ kind: 'timer', text: '1.5 hours', seconds: 5400 });
  expect(timers('knead for about 15 minutes.', 'en')[0].seconds).toBe(900);
});
it('segments rebuild the original text', () => {
  for (const [t, l] of [['蒸 15 分钟，关火焖 5 分钟', 'zh'], ['no times here', 'en'], ['Steam 15 minutes, rest 5 minutes', 'en']] as const)
    expect(splitDurations(t, l).map((s) => s.text).join('')).toBe(t);
});
// tests/countdown.test.ts
it('secondsLeft', () => {
  expect(secondsLeft(10_000, 0)).toBe(10); expect(secondsLeft(10_000, 9_001)).toBe(1);
  expect(secondsLeft(10_000, 10_000)).toBe(0); expect(secondsLeft(10_000, 12_000)).toBe(0);
});
it('formatRemaining', () => {
  expect(formatRemaining(900)).toBe('15:00'); expect(formatRemaining(59)).toBe('0:59'); expect(formatRemaining(0)).toBe('0:00');
  expect(formatRemaining(3600)).toBe('1:00:00'); expect(formatRemaining(5400)).toBe('1:30:00');
});
```

- [ ] **Step 2: 跑测试，确认失败**

Run: `npx vitest run tests/durations.test.ts tests/countdown.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现**

识别规则（时长的正则）：

```ts
const ZH = /(\d+(?:\.\d+)?)(?:\s*[–~-]\s*\d+(?:\.\d+)?)?\s*(分钟|小时)/g;
const EN = /(\d+(?:\.\d+)?)(?:\s*[–-]\s*\d+(?:\.\d+)?)?\s*(minutes?|mins?|hours?|hrs?)\b/gi;
// seconds = Math.round(第一个数 * (单位是 小时/hour/hr ? 3600 : 60))
```

- [ ] **Step 4: 跑测试，确认通过**

Run: `npm run ci`
Expected: 全部通过

- [ ] **Step 5: 提交**

```bash
git add src/lib/durations.ts src/lib/countdown.ts tests/durations.test.ts tests/countdown.test.ts
git commit -m "Find durations in step text; countdown formatting"
```

---

### Task 4: 打勾的存取

**Files:**
- Create: `src/lib/step-ticks.ts`
- Test: `tests/step-ticks.test.ts`

**Interfaces:**
- Produces: `export function stepsFingerprint(steps: readonly string[]): string`（稳定的短哈希，比如对 `steps.join('\u0001')` 做 32 位 FNV-1a，转 16 进制）。
- Produces: `export function loadTicks(storage: Pick<Storage, 'getItem'> | null, recipeId: string, fp: string): Set<number>`；`export function saveTicks(storage: Pick<Storage, 'setItem' | 'removeItem'> | null, recipeId: string, fp: string, ticks: ReadonlySet<number>): void`。存储键 `bakerlab:ticks:<recipeId>`，值 `{"fp": fp, "done": [从小到大的序号]}`；集合为空时 `removeItem`。任何读写异常都吞掉（读返回空集合）。

- [ ] **Step 1: 写失败的测试**

```ts
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }; };
it('round trip', () => { const s = mem(); saveTicks(s, 'r1', 'fp', new Set([2, 0])); expect(s.m.get('bakerlab:ticks:r1')).toBe('{"fp":"fp","done":[0,2]}'); expect([...loadTicks(s, 'r1', 'fp')]).toEqual([0, 2]); });
it('stale fingerprint gives nothing', () => { const s = mem(); saveTicks(s, 'r1', 'old', new Set([1])); expect(loadTicks(s, 'r1', 'new').size).toBe(0); });
it('empty set removes the key', () => { const s = mem(); saveTicks(s, 'r1', 'fp', new Set([1])); saveTicks(s, 'r1', 'fp', new Set()); expect(s.m.has('bakerlab:ticks:r1')).toBe(false); });
it('survives broken storage', () => {
  const bad = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => { throw new Error('x'); } };
  expect(loadTicks(bad, 'r1', 'fp').size).toBe(0); expect(() => saveTicks(bad, 'r1', 'fp', new Set([1]))).not.toThrow();
  expect(loadTicks(null, 'r1', 'fp').size).toBe(0); expect(() => saveTicks(null, 'r1', 'fp', new Set([1]))).not.toThrow();
  const s = mem(); s.m.set('bakerlab:ticks:r1', 'not json'); expect(loadTicks(s, 'r1', 'fp').size).toBe(0);
});
it('fingerprint changes when a step changes', () => {
  expect(stepsFingerprint(['a', 'b'])).toBe(stepsFingerprint(['a', 'b']));
  expect(stepsFingerprint(['a', 'b'])).not.toBe(stepsFingerprint(['a', 'c']));
  expect(stepsFingerprint(['ab'])).not.toBe(stepsFingerprint(['a', 'b']));
});
```

- [ ] **Step 2: 跑测试，确认失败**

Run: `npx vitest run tests/step-ticks.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现 `src/lib/step-ticks.ts`**

- [ ] **Step 4: 跑测试，确认通过**

Run: `npm run ci`
Expected: 全部通过

- [ ] **Step 5: 提交**

```bash
git add src/lib/step-ticks.ts tests/step-ticks.test.ts
git commit -m "Store step checkmarks per recipe with a steps fingerprint"
```

---

### Task 5: 首页拍立得

**Files:**
- Modify: `src/components/HomePage.astro`、`src/components/RecipeCard.astro`、`src/styles/home.css`

**Interfaces:**
- Consumes: `CATEGORY_KEY`、`m.brandSub`（Task 2）；CSS 变量（Task 1）。

- [ ] **Step 1: 改标记**

- `HomePage.astro`：`<main class="home" data-home-root …>` 里面包一层 `<div class="sheet home-sheet">`，所有现有内容放进去。标题改成 `<h1 class="brand">BakerLab<span class="brand-sub">{m.brandSub}</span></h1>` 和 `<p class="tagline">{m.tagline}</p>`。分类按钮加 `data-cat={CATEGORY_KEY[c]}`（"全部"不加）。
- `RecipeCard.astro`：`<a class="card polaroid" data-card data-id data-category data-cat={CATEGORY_KEY[recipe.category]} href>`，里面依次是 `<span class="tape" aria-hidden="true"></span>`、照片（`Image` 的 `widths`/`sizes` 不变）或 `.card-empty` 占位、`<span class="card-title">`、`<span class="card-sub">`。

- [ ] **Step 2: 写 `home.css`**

照片 4:3；拍立得白边（约 8px 8px 10px）、阴影；按位置倾斜：`:nth-child(3n+1)` -2.2°、`(3n+2)` 1.6°、`(3n)` -0.8°；`:hover`/`:focus-visible` 时 `rotate(0) translateY(-8px) scale(1.04)`，`transition: transform .45s cubic-bezier(.3, 1.6, .5, 1)`；胶带颜色按 `[data-cat]` 取分类胶带色；`.card-title` 用 `var(--hand)`，`.brand` 用 `var(--brand-font)`、`.brand-sub` 用 `var(--hand)`；分类按钮选中时用对应胶带色作底。搜索结果和"没有找到"用纸上风格。

- [ ] **Step 3: 验证**

Run: `npm run ci`，然后 `npm run preview`，对 `/bakerlab/` 和 `/bakerlab/en/` 截图：1440 宽（`--force-device-scale-factor=2`）和 390 宽（放进 390px 宽的 iframe 里截，headless Chrome 的窗口不能窄于约 500px）。
Expected: CI 全过；截图里是桌面 + 纸 + 拍立得，胶带颜色对应分类（花卷绿、马卡龙黄），文字清楚，手机上一行 2 张。

- [ ] **Step 4: 提交**

```bash
git add src/components/HomePage.astro src/components/RecipeCard.astro src/styles/home.css
git commit -m "Home page as polaroids on a paper sheet"
```

---

### Task 6: 食谱页布局和静态标记

**Files:**
- Create: `src/components/Steps.astro`
- Modify: `src/components/RecipePage.astro`、`src/components/BakeInfo.astro`、`src/components/ScaleTable.astro`（只改类名/包裹，不改数据钩子）、`src/styles/recipe.css`

**Interfaces:**
- Consumes: `splitDurations`（Task 3）、`stepsFingerprint`（Task 4）、`CATEGORY_KEY`、`m.stamp`、`m.notes`、`m.clearTicks`、`m.ariaTick`、`m.ariaTimer`（Task 2）。
- Produces（Task 7、8 依赖的标记）：
  - `<main class="recipe" data-recipe-root data-lang data-recipe-id={id} data-steps-fp={stepsFingerprint(recipe.steps)}>`（**两种语言都用中文的 `recipe.steps` 算指纹**）
  - `<section class="steps" data-steps>` → `.steps-head` 里有 `<h2>{m.steps(n)}</h2>` 和 `<button type="button" class="ticks-clear" data-ticks-clear hidden>{m.clearTicks}</button>`；`<ol>` 里每步 `<li data-step={i}>`：`<button type="button" class="tick" data-tick={i} aria-pressed="false" aria-label={m.ariaTick(i + 1)}>{i + 1}</button>` + `<span class="step-text">`，文字片段原样输出，时长片段输出 `<button type="button" class="timer" data-timer={seconds} data-label={text} aria-label={m.ariaTimer(text)}>{text}</button>`。⏱ 图标用 CSS `::before` 画，不写进文字。

- [ ] **Step 1: 改 `RecipePage.astro` 结构**

```
main.recipe (钩子同上)
  div.sheet.recipe-sheet
    div.topbar：返回链接（.back，手写体）+ LangSwitch
    div.recipe-grid
      div.col-left
        figure.polaroid.hero-frame[data-cat]：span.tape、Image.hero.develop（widths [480,800,1200]，sizes "(min-width: 860px) 320px, 100vw"）或 div.hero-empty；span.stamp：{m.stamp}<b>✓</b>
        h1.title
        p.meta：span.tag[data-cat]{分类}、span.tag{份量}
        p.source（现有"改编自"标记原样搬过来，没有来源就不输出）
        BakeInfo
        aside.sticky（有 notes 才输出）：h2{m.notes}、p{notes}
      div.col-right：ScaleTable、Steps
```

- [ ] **Step 2: `BakeInfo.astro` 加图标**

`<section class="bake heat">` 的 `<h2>` 前面放一个 `aria-hidden="true"` 的内联 SVG：烤箱（bake）或蒸锅（steam，用样稿 `recipe-page.html` 里那个）。

- [ ] **Step 3: 写 `recipe.css`**

两栏：`@media (min-width: 860px)` 用 `grid-template-columns: 320px minmax(0, 1fr)`、`gap: 40px`。窄屏：`.recipe-grid` 用纵向 flex，`.col-left { display: contents }`，`.col-right { order: 2 }`，`.sticky { order: 3 }`，得到顺序：照片 → 标题 → 标签 → 来源 → 加热 → 换算/材料 → 步骤 → 便利贴。照片 4:3、拍立得转 -2°、胶带按分类色；印章是圆形双线框、莓果色、转 14°，压在照片右下角。材料表：分组行用 `var(--hand)` 加黄色荧光笔痕，行间浅虚线，`td.out` 加粗强调色，`tr.short` 保留高亮（换新颜色），"我家有"输入框为虚下划线（字号 16px）。步骤：`.tick` 是手绘感圆圈编号（不规则 `border-radius`），`li.done .tick` 绿底白 ✓（用 CSS 换掉数字），`li.done .step-text` 变淡加删除线。`.timer` 绿色小圆角按钮、`::before` 放 ⏱；`.timer.run` 反色；`.timer.done` 用莓果色。便利贴黄色、转 1.5°、顶上贴白色半透明胶带。

- [ ] **Step 4: 验证标记和指纹**

Run: `npm run ci`，然后：

```bash
grep -o 'class="timer"' dist/recipes/pepper-salt-flower-rolls/index.html | wc -l      # 6
grep -o 'class="timer"' dist/en/recipes/pepper-salt-flower-rolls/index.html | wc -l   # 6
for f in dist/recipes/*/index.html; do id=$(basename $(dirname $f)); a=$(grep -o 'data-steps-fp="[^"]*"' $f); b=$(grep -o 'data-steps-fp="[^"]*"' dist/en/recipes/$id/index.html); [ "$a" = "$b" ] && echo "$id same" || echo "$id DIFFERENT"; done
```

Expected: 两个 6；每个食谱都打印 `same`。然后像 Task 5 那样对两个食谱的中英文页截图（1440 和 390），和 `recipe-page.html` 样稿对照。

- [ ] **Step 5: 提交**

```bash
git add src/components src/styles/recipe.css
git commit -m "Recipe page: two-column notebook layout, stamp, sticky note, step markup"
```

---

### Task 7: 步骤打勾

**Files:**
- Create: `src/scripts/steps.ts`
- Modify: `src/components/RecipePage.astro`（页面脚本里调用）
- Test: `tests/steps.test.ts`（`// @vitest-environment happy-dom`）

**Interfaces:**
- Consumes: Task 6 的标记；`loadTicks`/`saveTicks`（Task 4）。
- Produces: `export function safeLocalStorage(): Storage | null`（取 `window.localStorage` 抛错就返回 null）；`export function initSteps(root: HTMLElement, storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): void`（从 `root.dataset.recipeId`、`root.dataset.stepsFp` 读取 id 和指纹）。

- [ ] **Step 1: 写失败的测试**

测试里手动拼最小 DOM：`root` 带 `data-recipe-id="r1" data-steps-fp="fp"`，3 个 `li[data-step]`，每个有 `.tick[data-tick]` 和 `.step-text`，第 2 步的文字里有一个 `.timer`，再加一个隐藏的 `[data-ticks-clear]`；存储用 Task 4 测试里的那种内存 Map。

```ts
it('clicking a tick marks the step and saves', () => { /* 点 data-tick="1" → li[1] 有 done、aria-pressed="true"、清空按钮不再 hidden、存储里是 {"fp":"fp","done":[1]} */ });
it('clicking the step text toggles, clicking a timer does not', () => { /* 点 li[0] 的 .step-text → done；点 li[1] 里的 .timer → li[1] 没有 done */ });
it('restores saved ticks on load and ignores stale ones', () => { /* 先存 {"fp":"fp","done":[2]} → init 后 li[2] done；换成 fp 为 "old" → 没有任何 done */ });
it('clear unticks everything', () => { /* 勾两步 → 点清空 → 没有 done，清空按钮 hidden，存储键被删 */ });
it('works without storage', () => { /* initSteps(root, null) → 点击照样切换 */ });
```

- [ ] **Step 2: 跑测试，确认失败**

Run: `npx vitest run tests/steps.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现 `src/scripts/steps.ts`，并在 `RecipePage.astro` 的页面脚本里 `initSteps(root, safeLocalStorage())`**

用一个 `click` 监听挂在 `[data-steps]` 上：点到 `.timer` 直接忽略；点到 `.tick` 或 `.step-text` 就切换所在的 `li`。

- [ ] **Step 4: 跑测试，确认通过**

Run: `npm run ci`
Expected: 全部通过

- [ ] **Step 5: 提交**

```bash
git add src/scripts/steps.ts src/components/RecipePage.astro tests/steps.test.ts
git commit -m "Tap a step to check it off, remembered on this device"
```

---

### Task 8: 步骤计时器（含屏幕常亮）

**Files:**
- Create: `src/scripts/timers.ts`、`src/scripts/timer-effects.ts`
- Modify: `src/components/RecipePage.astro`（页面脚本里调用）
- Test: `tests/timers.test.ts`（happy-dom，`vi.useFakeTimers()`）

**Interfaces:**
- Consumes: Task 6 的 `.timer[data-timer][data-label]`；`secondsLeft`、`formatRemaining`（Task 3）；`MESSAGES[lang].timerDone`（Task 2）。
- Produces: `export interface TimerEffects { prime(): void; ding(): void; keepAwake(on: boolean): void }`；`export function initTimers(root: HTMLElement, lang: Lang, effects: TimerEffects, now?: () => number): void`（`now` 默认 `Date.now`）；`export function browserTimerEffects(): TimerEffects`（在 `timer-effects.ts`）。

行为：
- 点空闲的计时器：调 `effects.prime()`，记 `deadline = now() + 秒数 * 1000`，加 `run` 类、`aria-pressed="true"`，文字显示 `formatRemaining(secondsLeft(deadline, now()))`。
- 只要有计时器在走，就保持一个每秒一次的 `setInterval` 刷新所有在走的计时器；`document` 的 `visibilitychange` 也立刻刷新一次。
- 剩 0 秒：去掉 `run`、加 `done`，文字变成 `timerDone`，`effects.ding()` **只调一次**。
- 点在走的计时器 = 取消：恢复 `data-label` 原文字；点 `done` 的计时器 = 复原成原文字。
- 在走的计时器个数从 0 变 1 时调 `keepAwake(true)`，变回 0 时（到点或取消）调 `keepAwake(false)`；没有在走的就停掉 interval。

- [ ] **Step 1: 写失败的测试**

```ts
// 用 vi.setSystemTime(0) 起步，effects 用 vi.fn() 记录调用；DOM 里两个 .timer：data-timer="900" data-label="15 分钟"、data-timer="300" data-label="5 分钟"
it('starts, counts down and keeps the screen awake', () => { /* 点第一个 → 文字 '15:00'、有 run、prime 调 1 次、keepAwake(true) 调 1 次；advanceTimersByTime(1000) → '14:59' */ });
it("finishes once with a ding", () => { /* advanceTimersByTime(900_000) → 文字 '时间到'、有 done；ding 1 次；再推进 10_000 → ding 仍 1 次；keepAwake 最后一次参数是 false */ });
it('cancel restores the label', () => { /* 点两次 → 文字 '15 分钟'、没有 run；keepAwake(false) */ });
it('keeps awake until the last timer stops', () => { /* 两个都点 → keepAwake(true) 只 1 次；取消一个 → 没有 keepAwake(false)；取消第二个 → keepAwake(false) */ });
it('catches up after the tab was hidden', () => { /* 点第二个(300s)；vi.setSystemTime(400_000)（不推进 interval）；派发 visibilitychange → 文字 '时间到'、ding 1 次 */ });
it('English label', () => { /* lang 'en' 下到点后文字是 "Time's up" */ });
```

- [ ] **Step 2: 跑测试，确认失败**

Run: `npx vitest run tests/timers.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现 `timers.ts`；实现 `timer-effects.ts`**

`browserTimerEffects()`：
- `prime()`：第一次调用时，如果有 `navigator.audioSession`，先设 `type = 'playback'`，再新建 `AudioContext`；之后每次都 `resume()`。必须在点击里调用，浏览器才允许出声。
- `ding()`：用振荡器发两声短"叮"（比如 880Hz，每声约 0.15 秒），再调 `navigator.vibrate?.([200, 100, 200])`。
- `keepAwake(on)`：`on` 时 `navigator.wakeLock?.request('screen')`，并在 `visibilitychange` 回到 `visible` 且仍需要时重新申请；`off` 时释放。

所有浏览器接口都包在 try/catch 里，不支持就跳过。`RecipePage.astro` 的页面脚本里调 `initTimers(root, lang, browserTimerEffects())`。

- [ ] **Step 4: 跑测试，确认通过**

Run: `npm run ci`
Expected: 全部通过

- [ ] **Step 5: 在真浏览器里点一下**

`npm run preview`，在 Chrome 打开花卷页面，点"15 分钟"开始倒计时，再点取消；把测试用的计时器临时改成 3 秒（只改本地、不提交，或在开发者工具里改 `data-timer`），确认会"叮"一声、显示"时间到"。

- [ ] **Step 6: 提交**

```bash
git add src/scripts/timers.ts src/scripts/timer-effects.ts src/components/RecipePage.astro tests/timers.test.ts
git commit -m "Step timers with ding, wake lock and catch-up after background"
```

---

### Task 9: 换算时数字跳一下

**Files:**
- Modify: `src/scripts/recipe-page.ts`、`src/styles/recipe.css`
- Test: `tests/recipe-page.test.ts`

**Interfaces:**
- Produces: `render()` 之后，文字和上一次不同的 `[data-out]` 带上 `bump` 类（先移除、读一次 `offsetWidth`、再加上，以便重播动画）；第一次渲染不加。

- [ ] **Step 1: 写失败的测试（加在 `tests/recipe-page.test.ts`）**

```ts
it('bumps only the outputs that changed', () => {
  const root = mount(chiffon);
  expect(root.querySelectorAll('[data-out].bump').length).toBe(0);
  type(root.querySelector<HTMLInputElement>('[data-target="size"]')!, '8');
  const rows = [...root.querySelectorAll('tr[data-row]')];
  // 柠檬汁那行（"几滴"）文字不变，不跳；面粉那行变了，要跳
  const lemon = rows.find((r) => r.textContent!.includes('柠檬汁'))!;
  const flour = rows.find((r) => r.textContent!.includes('低筋面粉'))!;
  expect(flour.querySelector('[data-out]')!.classList.contains('bump')).toBe(true);
  expect(lemon.querySelector('[data-out]')!.classList.contains('bump')).toBe(false);
});
```

- [ ] **Step 2: 跑测试，确认失败**

Run: `npx vitest run tests/recipe-page.test.ts`
Expected: FAIL（没有 bump 类）

- [ ] **Step 3: 实现；在 `recipe.css` 加 `bump` 动画**（约 0.45 秒，中途 `translateY(-4px) scale(1.18)`）

- [ ] **Step 4: 跑测试，确认通过**

Run: `npm run ci`
Expected: 全部通过

- [ ] **Step 5: 提交**

```bash
git add src/scripts/recipe-page.ts src/styles/recipe.css tests/recipe-page.test.ts
git commit -m "Changed amounts bump when scaling"
```

---

### Task 10: 翻页、显影、减少动态效果，以及 404 页

**Files:**
- Modify: `src/styles/motion.css`、`src/pages/404.astro`
- Test: `tests/motion-css.test.ts`（新建）

**Interfaces:**
- Consumes: `.home-sheet`（Task 5）、`.recipe-sheet`、`.hero.develop`（Task 6）。

- [ ] **Step 1: 写失败的测试**

```ts
const css = readFileSync('src/styles/motion.css', 'utf8');
it('opts into cross-document view transitions', () => { expect(css).toMatch(/@view-transition\s*{\s*navigation:\s*auto;?\s*}/); });
it('turns motion off for reduced-motion users', () => {
  const block = css.slice(css.indexOf('prefers-reduced-motion'));
  expect(block).toContain('navigation: none'); expect(block).toContain('animation: none');
});
```

- [ ] **Step 2: 跑测试，确认失败**

Run: `npx vitest run tests/motion-css.test.ts`
Expected: FAIL

- [ ] **Step 3: 写 `motion.css`**

两种纸用不同的名字，这样从首页到食谱页时首页纸只"离开"、食谱纸只"进来"，用 `:only-child` 判断方向，不需要 JS：

```css
@view-transition { navigation: auto; }
.home-sheet { view-transition-name: home-sheet; }
.recipe-sheet { view-transition-name: recipe-sheet; }
::view-transition-old(root), ::view-transition-new(root) { animation: none; }     /* 桌面不动 */
::view-transition-group(home-sheet) { z-index: 2; }                              /* 首页纸在上面 */
::view-transition-old(home-sheet):only-child { animation: lift-away .8s cubic-bezier(.55, 0, .3, 1) both; }          /* 首页 → 食谱：抽走 */
::view-transition-new(home-sheet):only-child { animation: lift-away .8s cubic-bezier(.55, 0, .3, 1) reverse both; }  /* 食谱 → 首页：放回 */
::view-transition-new(recipe-sheet):only-child, ::view-transition-old(recipe-sheet):only-child { animation: none; }
@keyframes lift-away {
  0%   { transform: none; }
  25%  { transform: translateY(-12px) rotate(-1.5deg) scale(1.015); }
  100% { transform: translate(-118%, -30px) rotate(-14deg); }
}
```

同语言切换（中文页 ↔ 英文页）两边纸名字相同，保持浏览器默认的短淡入淡出。显影：`.hero.develop` 播 3.2 秒的 `develop`（从 `brightness(1.9) saturate(0) contrast(.55) blur(1.5px)` 到正常，参考样稿）。最后加：

```css
@media (prefers-reduced-motion: reduce) {
  @view-transition { navigation: none; }
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

- [ ] **Step 4: 404 页换新风格**

`404.astro` 的内容包进 `<div class="sheet home-sheet">`，标题用 `.brand` 风格，文字保持不变。

- [ ] **Step 5: 验证**

Run: `npm run ci`，再 `npm run preview`，在 Chrome 里从首页点开食谱、点"返回首页"、用浏览器后退、切换中英文，各看一次。
Expected: CI 全过；打开食谱时首页纸掀起、滑到左边，回首页时滑回来盖住；桌面不动；切语言只是淡入淡出。

- [ ] **Step 6: 提交**

```bash
git add src/styles/motion.css src/pages/404.astro tests/motion-css.test.ts
git commit -m "Slide-the-sheet page transitions, photo develop, reduced motion, 404"
```

---

### Task 11: 全面检查，交给用户看

**Files:**
- Modify: `CLAUDE.md`（"项目结构"里补：样式分在 `src/styles/` 的 4 个文件；步骤打勾和计时器在 `src/scripts/steps.ts`、`timers.ts`）

- [ ] **Step 1: 正式构建全量检查**

Run: `npm run ci`
Expected: 全部通过

- [ ] **Step 2: 截图检查（正式构建）**

`npm run preview` 后截图：首页、两个食谱页、404，中英文各一份；每份 1440 宽（2 倍像素）和 390 宽（iframe）。逐张对照样稿看：数字清楚、表格对齐、胶带颜色对、没有文字被遮挡。

- [ ] **Step 3: 溢出检查**

用 headless Chrome 的调试协议（或 iframe 里的脚本）在 390px 宽打开上面每个页面，执行 `document.documentElement.scrollWidth <= document.documentElement.clientWidth`。
Expected: 全部为 true。

- [ ] **Step 4: 草稿食谱检查（没有照片、没有小贴士、上下火、圆模）**

Run: `PUBLIC_SHOW_DRAFTS=true npx astro build && npx astro preview`，截 `example-chiffon` 和 `example-butter-cookies` 的中英文页（1440 和 390）。看完后**重新跑一次 `npm run ci`**，让 `dist` 回到不含草稿的正式构建。
Expected: 没有照片的拍立得是整齐的占位；没有小贴士时左栏不留空洞；"上火/下火"正常显示。

- [ ] **Step 5: 更新 `CLAUDE.md` 并提交**

```bash
git add CLAUDE.md
git commit -m "Document the new styles and step scripts"
```

- [ ] **Step 6: 给用户本地预览**

`npm run preview`，打开首页和花卷页给用户看，请用户试翻页、打勾、计时器。用户满意后，再问要不要合并到 `main` 并上线。
