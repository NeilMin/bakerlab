# BakerLab 中英双语 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 给已上线的 BakerLab 加上完整的英文版。英文页面放在 `/bakerlab/en/` 下，每页都能在 `中文 | EN` 之间切换到同一页面；有食谱漏了英文、英文页面混进中文、或者草稿上了英文网站，生成就失败。

**Architecture:** 英文内容和中文写在同一个食谱 YAML 里（`_en` 字段），材料英文名统一来自材料词典 `src/data/ingredients-en.ts`。界面文字集中在 `src/i18n/ui.ts` 的 `MESSAGES`。所有纯函数加一个最后的参数 `lang: Lang = 'zh'`，计算本身不变。页面主体搬进带 `lang` 参数的组件，由 `src/pages/` 和 `src/pages/en/` 下的薄页面各生成一份。`scripts/check-dist.ts` 增加英文页面的检查。

**Tech Stack:** 不变：Node.js 26.13.1、Astro 7.4.12、TypeScript 6.0.3、@astrojs/check 0.9.12、Vitest 5.1.0、happy-dom 21.0.4、sharp 0.35.5。**不加任何新依赖**。

**Spec:** [`docs/superpowers/specs/2026-11-18-bakerlab-english-design.md`](../specs/2026-11-18-bakerlab-english-design.md)（本次的依据）。没提到的地方照第一版 [`2026-11-16-bakerlab-design.md`](../specs/2026-11-16-bakerlab-design.md) 和 [第一版计划](2026-11-16-bakerlab-v1.md)。

## Global Constraints

- 不加新依赖；样式用普通 CSS，颜色只用 `src/styles/global.css` 里已有的变量
- 中文网址不变；英文是 `/bakerlab/en/` 和 `/bakerlab/en/recipes/<id>/`。站内链接都用 `localePath()`（Task 3），它内部走 `withBase()`
- `<html lang="zh-CN">`（中文页、404）和 `<html lang="en">`（英文页）
- **中文页面的文字一个字都不改。** 现有测试的期望值（`toBe`/`toEqual` 里的中文）一律不许改；只允许给测试输入补上新的必填 `_en` 字段
- `type Lang = 'zh' | 'en'`。所有改成按语言输出的纯函数，`lang` 都是**最后一个参数，默认 `'zh'`**
- 英文文案不在数字前用冠词 `a`/`an`（会出现 "a 8-inch"）。需要时用 `one` 或改写
- 温度先摄氏后华氏：`145°C / 295°F`。克数写法和中文一样：`70g`
- "中文字符"统一由 `src/lib/cjk.ts` 的 `CJK_RE` 判断：`/[　-〿㐀-䶿一-鿿＀-￯]/`
- 手机优先：360px 宽不能横向滚动；输入框字号不小于 16px
- 在新分支 `feat/i18n` 的 worktree 里开发（superpowers:using-git-worktrees）。Task 9 之前**不推送 `main`**
- 每次 commit message 结尾加：`Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`

## Review Focus

1. **YAML 一行写法里的英文逗号。** `{ note_en: Unsalted, softened }` 会把 `softened` 解析成一个多余的键，而 zod 默认会悄悄丢掉它，结果英文只剩 "Unsalted"。用户希望直接报错。测试：Task 2 用 strict 对象拒绝未知字段。
2. **数量是 1 时的英文单复数，以及数字前的冠词。** 用户希望看到 "1 egg"、"1 yolk"，不是 "1 eggs"；也不能出现 "a 8-inch"。测试：Task 4 用 `mixedEggs`（1 个全蛋、1 个蛋黄）和 `eqPan`。
3. **切换链接和 hreflang 的路径。** 本地正常，上线后缺 `/bakerlab/` 前缀，或者跳到首页而不是同一个食谱。用户希望点 EN 就到同一个食谱的英文页。验证：Task 6 检查生成的 HTML。
4. **英文搜索的大小写、复数和英式说法。** 用户希望搜 `Eggs`、`Butter`、`icing sugar` 都能找到。测试：Task 5。
5. **英文更长，手机上会撑破。** 比如 "Recipe: 6-inch round pan → your pan" 加输入框和下拉框。用户希望 360px 宽时不横向滚动。验证：Task 6 的 CSS 允许换行，Task 9 和用户一起在手机宽度下看。

---

### Task 1: 中文检测、材料词典、英文名查询

**Files:**
- Create: `src/lib/cjk.ts`、`src/data/ingredients-en.ts`、`tests/cjk.test.ts`
- Modify: `src/lib/names.ts`、`tests/names.test.ts`

**Interfaces:**
- Produces:
  - `CJK_RE: RegExp`、`hasChinese(s: string): boolean`
  - `visibleChinese(html: string): string | null`：返回第一处中文前后约 20 个字符的片段，没有中文时返回 `null`
  - `INGREDIENTS_EN: Record<string, string>`：key 是**标准名**（`canonicalName` 的结果）
  - `SYNONYMS_EN: Record<string, readonly string[]>`：key 必须是 `INGREDIENTS_EN` 里的某个值
  - `englishName(name: string): string | undefined`：先 `canonicalName`，再查 `INGREDIENTS_EN`
  - `englishCanonicalsForQuery(query: string): string[]`：query 已去空格并转小写；返回别名**等于或包含** query 的那些英文标准名

- [ ] **Step 1: 写失败的测试 `tests/cjk.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { hasChinese, visibleChinese } from '../src/lib/cjk';

describe('hasChinese', () => {
  it('detects Han characters and CJK punctuation only', () => {
    expect(hasChinese('安佳 Anchor')).toBe(true);
    expect(hasChinese('（')).toBe(true);
    expect(hasChinese('Kerrygold')).toBe(false);
    expect(hasChinese("Trader Joe's · 145°C / 295°F – ×0.71 ✓ …")).toBe(false);
  });
});
describe('visibleChinese', () => {
  it('finds Chinese in text and human-facing attributes', () => {
    expect(visibleChinese('<p>你好</p>')).toContain('你好');
    expect(visibleChinese('<img alt="马卡龙">')).toContain('马卡龙');
    expect(visibleChinese('<input placeholder="个">')).not.toBeNull();
    expect(visibleChinese('<title>烘焙</title>')).not.toBeNull();
  });
  it('ignores scripts, styles, lang="zh-CN" elements, data-* and value attributes', () => {
    expect(visibleChinese('<script type="application/json">{"a":"中文"}</script><p>ok</p>')).toBeNull();
    expect(visibleChinese('<style>.a::after{content:"中"}</style>')).toBeNull();
    expect(visibleChinese('<a lang="zh-CN" href="/bakerlab/">中文</a> | <b>EN</b>')).toBeNull();
    expect(visibleChinese('<input data-have-key="细砂糖" placeholder="g">')).toBeNull();
    expect(visibleChinese('<option value="寸">in</option>')).toBeNull();
  });
});
```

- [ ] **Step 2: 在 `tests/names.test.ts` 末尾加失败的测试**

```ts
describe('englishName', () => {
  it('goes through canonical name', () => {
    expect(englishName('白砂糖')).toBe('caster sugar');
    expect(englishName('低粉')).toBe('cake flour');
    expect(englishName('蛋黄')).toBe('egg yolks');
    expect(englishName('不存在的材料')).toBeUndefined();
  });
  it('covers every ingredient used by the shipped recipes and fixtures', () => {
    for (const n of ['蛋黄','细砂糖','牛奶','玉米油','低筋面粉','蛋白','柠檬汁','黄油','糖粉','全蛋液','盐','全蛋','高筋面粉','水','奶油奶酪','淡奶油','杏仁粉','芭乐酱','抹茶粉'])
      expect(englishName(n), n).toBeDefined();
  });
});
describe('SYNONYMS_EN', () => {
  it('only points at dictionary names', () => {
    const values = new Set(Object.values(INGREDIENTS_EN));
    for (const k of Object.keys(SYNONYMS_EN)) expect(values.has(k), k).toBe(true);
  });
  it('englishCanonicalsForQuery matches whole or partial aliases', () => {
    expect(englishCanonicalsForQuery('icing sugar')).toEqual(['powdered sugar']);
    expect(englishCanonicalsForQuery('whipping')).toEqual(['heavy cream']);
  });
});
```

（在文件顶部补上 `englishName`、`englishCanonicalsForQuery`、`INGREDIENTS_EN`、`SYNONYMS_EN` 的 import。）

- [ ] **Step 3: 运行 `npx vitest run tests/cjk.test.ts tests/names.test.ts`**。Expected: FAIL（模块或导出不存在）

- [ ] **Step 4: 实现**
  - `src/lib/cjk.ts`：`visibleChinese` 的步骤：
    1. 去掉 `<script…>…</script>` 和 `<style…>…</style>`
    2. 去掉带 `lang="zh-CN"` 的元素，连同它的内部
    3. 取出 `alt`、`title`、`aria-label`、`placeholder` 四种属性的值
    4. 去掉所有标签，剩下文字
    5. 在步骤 3 和步骤 4 的结果里找 `CJK_RE`
  - `src/data/ingredients-en.ts` 的 `INGREDIENTS_EN`（至少这些）：
    - 粉类：低筋面粉 cake flour，高筋面粉 bread flour，中筋面粉 all-purpose flour，玉米淀粉 cornstarch，杏仁粉 almond flour，抹茶粉 matcha powder，可可粉 cocoa powder，奶粉 milk powder
    - 膨松剂：泡打粉 baking powder，小苏打 baking soda，酵母 yeast
    - 调味：盐 salt，香草精 vanilla extract
    - 糖：细砂糖 caster sugar，糖粉 powdered sugar，红糖 brown sugar，蜂蜜 honey
    - 油和奶：黄油 butter，玉米油 corn oil，植物油 vegetable oil，牛奶 milk，淡奶油 heavy cream，奶油奶酪 cream cheese，酸奶 yogurt
    - 蛋：全蛋 eggs，鸡蛋 eggs，全蛋液 beaten egg，蛋黄 egg yolks，蛋白 egg whites
    - 其他：柠檬汁 lemon juice，水 water，芭乐酱 guava spread，吉利丁片 gelatin sheets，黑巧克力 dark chocolate
  - `SYNONYMS_EN`（至少这些）：
    - `powdered sugar`: `icing sugar`、`confectioners' sugar`
    - `heavy cream`: `whipping cream`、`double cream`
    - `caster sugar`: `superfine sugar`、`granulated sugar`、`white sugar`
    - `cake flour`: `low-gluten flour`、`pastry flour`
    - `bread flour`: `high-gluten flour`、`strong flour`
    - `cornstarch`: `corn starch`、`cornflour`
    - `almond flour`: `almond meal`、`ground almonds`
    - `baking soda`: `bicarbonate of soda`

- [ ] **Step 5: 运行 `npm test`**。Expected：全部 PASS（原有 57 个加新的）

- [ ] **Step 6: Commit**：`feat: CJK detection and English ingredient dictionary`

---

### Task 2: 食谱格式加英文字段，补齐现有内容

**Files:**
- Modify: `src/lib/recipe-schema.ts`、`tests/recipe-schema.test.ts`、`tests/fixtures/recipes.ts`、`src/content/recipes/*.yaml`（三个）

**Interfaces:**
- Consumes: `englishName`、`hasChinese`（Task 1）
- Produces：`Recipe` 类型新增的字段如下。规则照 spec 7.2 的表；材料没有 `name_en`。
  - 食谱：`title_en: string`、`steps_en: string[]`、`notes_en?: string`、`source.platform_en?: string`
  - 计数基准：`unit_en: string`（只在 `basis.type` 是 `count` 时）
  - 分组：`name_en?: string`
  - 材料：`text_en?`、`note_en?`、`brand_en?`
  - 烤：`time_en: string`、`note_en?: string`
- 所有对象（食谱、source、每种 basis、分组、材料、烤）都改成 `z.strictObject`，未知字段直接报错

- [ ] **Step 1: 在 `tests/recipe-schema.test.ts` 加失败的测试**

```ts
describe('English fields', () => {
  it('requires title_en, steps_en of equal length, time_en and count unit_en', () => {
    const { title_en, ...noTitle } = cookies;
    expect(ok(noTitle)).toBe(false);
    expect(ok({ ...cookies, steps_en: [] })).toBe(false);
    expect(ok({ ...cookies, bake: [{ tempC: 165, time: '18 分钟' }] })).toBe(false);
    expect(ok({ ...cookies, basis: { type: 'count', count: 30, unit: '块' } })).toBe(false);
  });
  it('requires _en for note, text, notes and group name when present', () => {
    expect(ok(withItem({ name: '黄油', grams: 10, note: '软化' }))).toBe(false);
    expect(ok(withItem({ name: '柠檬汁', text: '几滴' }))).toBe(false);
    expect(ok({ ...cookies, notes: '好吃' })).toBe(false);
    expect(ok({ ...cookies, groups: [{ name: '面团', items: [{ name: '黄油', grams: 10 }] }] })).toBe(false);
  });
  it('requires brand_en / platform_en only when the original has Chinese', () => {
    expect(ok(withItem({ name: '黄油', grams: 10, brand: '安佳' }))).toBe(false);
    expect(ok(withItem({ name: '黄油', grams: 10, brand: '安佳', brand_en: 'Anchor' }))).toBe(true);
    expect(ok(withItem({ name: '黄油', grams: 10, brand: 'Kerrygold' }))).toBe(true);
    expect(ok({ ...cookies, source: { platform: '小红书' } })).toBe(false);
    expect(ok({ ...cookies, source: { platform: '小红书', platform_en: 'RedNote' } })).toBe(true);
  });
  it('rejects ingredients missing from the English dictionary', () => {
    expect(ok(withItem({ name: '神秘粉', grams: 10 }))).toBe(false);
  });
  it('rejects unknown keys (catches unquoted commas in YAML flow maps)', () => {
    expect(ok(withItem({ name: '黄油', grams: 10, note: '软化', note_en: 'Unsalted', 'softened at room temperature': null }))).toBe(false);
    expect(ok({ ...cookies, titel_en: 'typo' })).toBe(false);
  });
});
```

- [ ] **Step 2: 运行 `npx vitest run tests/recipe-schema.test.ts`**。Expected: FAIL

- [ ] **Step 3: 改 `src/lib/recipe-schema.ts`**
  - 条件性的规则用 `superRefine`，报错信息用中文写明字段，比如 `写了 note 就要写 note_en`、`steps_en 要和 steps 一样多（${a} 条 vs ${b} 条）`、`材料「${name}」没有英文名：请在 src/data/ingredients-en.ts 里加上`
  - 原有的规则和报错信息不变

- [ ] **Step 4: 补齐测试数据 `tests/fixtures/recipes.ts`**

  只加字段，不改原有的值：

  | 测试数据 | 要加的英文 |
  |---|---|
  | `chiffon` | `title_en: '6-inch Chiffon Cake'`；分组 `name_en: 'Yolk batter'` / `'Meringue'`；牛奶 `brand_en: 'Sample Milk'`；柠檬汁 `text_en: 'a few drops'`；烤 `time_en: '50 min'`；`steps_en` 一条 |
  | `cookies` | `title_en: 'Butter Cookies'`；`unit_en: 'cookies'`；黄油 `brand_en: 'Sample Butter, unsalted'`；`time_en: '18–20 min'`；`steps_en` 一条 |
  | `mixedEggs` | `title_en: 'Mixed Egg Test'`；`unit_en: 'pieces'`；`time_en: '20 min'`；`steps_en` 一条 |
  | `rectCake` | `title_en: 'Rectangle Cake Test'`；`time_en: '30 min'`；`steps_en` 一条 |
  | `loafBread` | `title_en: 'Loaf Test'`；`time_en: '35 min'`；`steps_en` 一条 |

  其他测试文件里直接写的 `BakeStage`、`Basis` 输入（如 `tests/format.test.ts`），也只补必填的 `_en` 字段，期望值不动

- [ ] **Step 5: 补齐三个 YAML**

  英文里有逗号时，整个值加双引号。

  **`guava-matcha-macarons.yaml`：**
  - `title_en: Guava & Matcha Macarons`
  - 基准：`unit_en: macarons`
  - 分组：`Macaron shells`、`French buttercream`、`Flavorings (split the buttercream in half, one flavor each)`
  - 黄油：`note_en: "Unsalted, softened at room temperature"`
  - 烤：`time_en: 14–16 min`，`note_en: "Preheat to 150°C, then turn down to 140–145°C on the lower-middle rack"`
  - `steps_en`：11 条，一条对一条翻译中文步骤，顺序相同。要求：
    - 所有数字、温度、时间都和中文一样
    - 温度写 `°C`
    - 用祈使句，口语、好照着做
    - 保留 "macaronage"
    - 中文步骤里的引号和括号换成英文的

  **`example-chiffon.yaml`：**
  - `title_en: (Sample) 6-inch Chiffon Cake`
  - 来源：`platform_en: RedNote`
  - 分组和材料：照 `chiffon` 测试数据
  - `steps_en` 一条

  **`example-butter-cookies.yaml`：**
  - `title_en: (Sample) Butter Cookies`
  - `unit_en: cookies`
  - 黄油：`brand_en: "Sample Butter, unsalted"`，`note_en: softened at room temperature`
  - `time_en: 18–20 min`
  - `steps_en` 一条

- [ ] **Step 6: 运行 `npm run ci`**。Expected：测试全部 PASS，`astro check` 0 errors，生成成功，草稿检查通过

- [ ] **Step 7: Commit**：`feat: English fields in recipe schema and content`

---

### Task 3: 界面文字词典、语言路径、显示格式按语言输出

**Files:**
- Create: `src/i18n/ui.ts`、`src/i18n/path.ts`、`src/i18n/recipe-text.ts`、`tests/i18n.test.ts`
- Modify: `src/lib/format.ts`、`tests/format.test.ts`

**Interfaces:**
- Consumes: `withBase`、`englishName`、`Recipe` 及相关类型
- Produces:
  - `type Lang = 'zh' | 'en'`；`LANGS: readonly Lang[] = ['zh', 'en']`
  - `interface Messages`，键名见下表；`MESSAGES: Record<Lang, Messages>`
  - `localePath(lang: Lang, path: string, base: string = import.meta.env.BASE_URL): string`：中文走 `withBase(path, base)`；英文走 `withBase('en/' + 去掉开头斜杠的 path, base)`
  - `otherLang(lang: Lang): Lang`
  - `recipe-text.ts` 里的取值函数，英文没有时都回退到中文原值：
    - 食谱：`recipeTitle(r, lang)`、`recipeSteps(r, lang)`、`recipeNotes(r, lang)`
    - 分组：`groupName(g, lang)`
    - 材料：`itemName(i, lang)`（英文走 `englishName`）、`itemBrand(i, lang)`（英文用 `brand_en ?? brand`）、`itemNote(i, lang)`、`itemText(i, lang)`
    - 烤：`stageTime(s, lang)`、`stageNote(s, lang)`
    - 来源：`sourcePlatform(src, lang)`
  - `format.ts`：`basisLabel(b, lang = 'zh')`、`formatBakeStage(s, lang = 'zh')`、`formatBake(stages, lang = 'zh')`

**`Messages` 的键和文字。** 中文一律等于现在代码里的原文（下表照抄），英文照下表：

| 键 | 中文 | 英文 |
|---|---|---|
| `htmlLang` | `zh-CN` | `en` |
| `langNavLabel` | 语言 | Language |
| `tagline` | 我做成功过的烘焙配方 | Bakes I've made and tested myself |
| `noRecipes` | 还没有食谱，第一个快来了。 | No recipes yet. The first one is coming soon. |
| `search` | 搜索食谱或食材… | Search recipes or ingredients… |
| `all` | 全部 | All |
| `category` | 蛋糕 / 吐司 / 饼干 / 其他（原样） | Cakes / Bread / Cookies / Other |
| `noPhoto` | 还没有成品照 | No photo yet |
| `back` | ← 返回首页 | ← Home |
| `adaptedFrom` | 改编自 | Adapted from |
| `steps(n)` | `步骤（${n} 步）` | `Steps (${n})` |
| `notes` | 我的笔记 | My notes |
| `bakeHeading` | 烘烤 | Baking |
| `notFound` | 找不到这个页面 | Page not found |
| `barPan(label)` | `想用的模具 ${label} →` | `Recipe: ${label} → your pan` |
| `barLoaf(capacity, label)` | `吐司盒 ${capacity}g →` | `Recipe: ${label} → your pan` |
| `barCount(label)` | `原来 ${label}，想做` | `Recipe makes ${label}; you want` |
| `ariaSize` / `ariaUnit` / `ariaLength` / `ariaWidth` / `ariaCapacity` / `ariaCount` | 想用的模具尺寸 / 单位 / 长 / 宽 / 吐司盒容量 / 想做的数量 | Your pan size / Unit / Length / Width / Loaf pan size / How many you want |
| `ariaEggs` | 家里有几个鸡蛋 | How many eggs you have |
| `ariaHave(name)` | `家里的${name}` | `${name} you have` |
| `unitCun` | 寸 | in |
| `headers` | 材料 · 品牌 / 成功配方 / 我家有 / 这次要用 | Ingredient · Brand / Recipe / I have / Use |
| `reset` | 清空 | Clear |
| `eggPlaceholder` | 个 | eggs |
| `eggHint` | 填鸡蛋个数 | Number of eggs |
| `linkedEggs(n)` | `按全部鸡蛋算，共需 ${n} 个` | `Whole eggs needed in total: ${n}` |
| `linkedTwo(g)` | `两组合计 ${g}g` | `Both rows together: ${g}g` |
| `linkedMany(rows, g)` | `${rows} 处合计 ${g}g` | `${rows} rows together: ${g}g` |
| `idle` | 在"我家有"填上不够的材料，可以填好几样。会自动按最缺的那样来算。 | Fill in "I have" for anything you're short on — several is fine. The scarcest one sets the amount. |
| `statusShort(name, f)` | `『${name}』最缺，按它算：全部 ${f}` | `Short on ${name}: everything is ${f}` |
| `statusShortTarget(label, t)` | `。${label}需要 ${t}，家里的不够` | `. Scaling for ${label} needs ${t}, but you don't have enough` |
| `statusOk(f)` | `家里的够用 ✓ 全部 ${f}` | `You have enough ✓ Everything ${f}` |
| `statusTarget(label, f)` | `按 ${label}计算：全部 ${f}` | `Scaled for ${label}: everything ${f}` |
| `warnLess(bake)` | `⚠️ 烤温和时间不按比例换算，量变少通常要缩短时间，建议提前开始观察。配方：${bake}` | `⚠️ Baking temperature and time don't scale. A smaller batch usually bakes faster, so start checking early. Recipe: ${bake}` |
| `warnMore(bake)` | `⚠️ 烤温和时间不按比例换算，量变多通常要延长时间，建议多观察。配方：${bake}` | `⚠️ Baking temperature and time don't scale. A bigger batch usually needs longer, so keep a close eye on it. Recipe: ${bake}` |
| `eqCount(n, unit)` | `约 ${n} ${unit}` | `About ${n} ${unit}` |
| `eqPan(label)` | `相当于约 ${label}的量` | `About the amount for one ${label}` |
| `eqRect(label)` | `相当于约 ${label}的量（长宽按同比例算）` | `About the amount for one ${label} (same proportions)` |
| `eggPoolName` | 鸡蛋 | eggs |
| `eggUnit(egg, n)` | `${n} 个` | `${n} ` + 全蛋 `egg/eggs`、蛋黄 `yolk/yolks`、蛋白 `white/whites`；`n === '1'` 时用单数 |
| `resultsHeading(q, n)` | `用到『${q}』的食谱（${n}）` | `Recipes with "${q}" (${n})` |
| `hitGrams(name, g)` | `${name} 用 ${g}g` | `${name}: ${g}g` |
| `hitSeeRecipe(name)` | `${name} 用量见食谱` | `${name}: see recipe` |
| `noResults(q)` | `没有找到"${q}"相关的食谱` | `No recipes found for "${q}"` |
| `noCategory` | 没有这个种类的食谱 | No recipes in this category |

**英文的 `basisLabel` 和烤温：**
- 模具：`6-inch round pan`、`18 cm round pan`、`8-inch square pan`、`20 cm square pan`、`20×10 cm rectangular pan`、`450 g loaf pan`、`30 cookies`（用 `unit_en`）
- 上下火：`Top heat 160°C / 320°F, bottom heat 150°C / 300°F`
- 备注用英文括号：` (…)`
- 多个烤的阶段之间用 `; ` 连接

- [ ] **Step 1: 写失败的测试 `tests/i18n.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { MESSAGES } from '../src/i18n/ui';
import { localePath, otherLang } from '../src/i18n/path';

describe('MESSAGES', () => {
  it('en has exactly the zh keys', () => {
    expect(Object.keys(MESSAGES.en).sort()).toEqual(Object.keys(MESSAGES.zh).sort());
  });
  it('egg units pluralize', () => {
    expect(MESSAGES.en.eggUnit('whole', '1')).toBe('1 egg');
    expect(MESSAGES.en.eggUnit('yolk', '2.4')).toBe('2.4 yolks');
    expect(MESSAGES.en.eggUnit('white', '1')).toBe('1 white');
    expect(MESSAGES.zh.eggUnit('yolk', '3')).toBe('3 个');
  });
});
describe('localePath', () => {
  it('prefixes base and en/', () => {
    expect(localePath('zh', '', '/bakerlab/')).toBe('/bakerlab/');
    expect(localePath('en', '', '/bakerlab/')).toBe('/bakerlab/en/');
    expect(localePath('en', '/recipes/x/', '/bakerlab')).toBe('/bakerlab/en/recipes/x/');
    expect(localePath('zh', 'recipes/x/', '/bakerlab/')).toBe('/bakerlab/recipes/x/');
    expect(otherLang('zh')).toBe('en');
  });
});
```

- [ ] **Step 2: 在 `tests/format.test.ts` 加失败的测试**

```ts
describe('format (en)', () => {
  it('basisLabel', () => {
    expect(f.basisLabel({ type: 'round', size: 6, unit: '寸' }, 'en')).toBe('6-inch round pan');
    expect(f.basisLabel({ type: 'round', size: 18, unit: 'cm' }, 'en')).toBe('18 cm round pan');
    expect(f.basisLabel({ type: 'square', size: 8, unit: '寸' }, 'en')).toBe('8-inch square pan');
    expect(f.basisLabel({ type: 'rect', length: 20, width: 10 }, 'en')).toBe('20×10 cm rectangular pan');
    expect(f.basisLabel({ type: 'loaf', capacity: 450 }, 'en')).toBe('450 g loaf pan');
    expect(f.basisLabel({ type: 'count', count: 30, unit: '块', unit_en: 'cookies' }, 'en')).toBe('30 cookies');
  });
  it('formatBakeStage / formatBake', () => {
    expect(f.formatBakeStage({ tempC: 165, time: '45 分钟', time_en: '45 min' }, 'en')).toBe('165°C / 330°F · 45 min');
    expect(f.formatBakeStage({ topC: 160, bottomC: 150, time: '50 分钟', time_en: '50 min' }, 'en'))
      .toBe('Top heat 160°C / 320°F, bottom heat 150°C / 300°F · 50 min');
    expect(f.formatBakeStage({ tempC: 180, time: '20 分钟', time_en: '20 min', note: '最后 10 分钟盖锡纸', note_en: 'cover with foil for the last 10 min' }, 'en'))
      .toBe('180°C / 355°F · 20 min (cover with foil for the last 10 min)');
    expect(f.formatBake([{ tempC: 180, time: '10 分钟', time_en: '10 min' }, { tempC: 165, time: '20 分钟', time_en: '20 min' }], 'en'))
      .toBe('180°C / 355°F · 10 min; 165°C / 330°F · 20 min');
  });
});
```

- [ ] **Step 3: 运行 `npx vitest run tests/i18n.test.ts tests/format.test.ts`**。Expected: FAIL

- [ ] **Step 4: 实现 `src/i18n/ui.ts`、`src/i18n/path.ts`、`src/i18n/recipe-text.ts`，并给 `format.ts` 加 `lang` 参数**
  - `Messages` 用 interface 定义，`MESSAGES.zh` 和 `MESSAGES.en` 都标注成 `Messages`，这样英文少了任何一条，TypeScript 就会报错
  - 中文分支的输出必须和现在逐字相同

- [ ] **Step 5: 运行 `npm test && npx astro check`**。Expected：全部 PASS，0 errors

- [ ] **Step 6: Commit**：`feat: UI dictionary, locale paths and English formatting`

---

### Task 4: 食谱页显示内容按语言输出，加中英数字一致检查

**Files:**
- Create: `src/lib/parity.ts`、`tests/parity.test.ts`
- Modify: `src/lib/recipe-view.ts`、`src/lib/recipes.ts`、`tests/recipe-view.test.ts`

**Interfaces:**
- Consumes: `MESSAGES`、`Lang`、`recipe-text.ts`、`basisLabel`/`formatBake`（带 lang）
- Produces:
  - `buildView(recipe, inputs, lang: Lang = 'zh'): RecipeView`（`RecipeView` 的结构不变）
  - `shortName(recipe, haveKey, lang: Lang = 'zh'): string`
  - `rowNumbers(view: RecipeView): string[]`：把每行 `baseText/baseSub/outText/outSub` 里的数字（`/\d+(?:\.\d+)?/g`）依次取出来
  - `parityProblems(recipe: Recipe): string[]`：用一组固定输入，分别按中文和英文跑 `buildView`。比较三样：`factor`、`status.kind`、`rowNumbers`。不一致的地方写成一条条中文说明，一致时返回空数组。固定输入：
    - 什么都不填
    - 目标设成"大约一半"和"大约两倍"各一次：计数和吐司盒，数值直接乘 0.5 和 2；圆模、方模的尺寸乘 0.7 和 1.4，单位和基准一样；长方形的长和宽各乘 0.7 和 1.4
    - 每个 haveKey 各填一次需要量的一半
  - `assertParity(id: string, recipe: Recipe): void`：有问题就抛出 `食谱「${id}」中英文算出的数字不一致：…`
- `recipe-view.ts` 里构造计数目标的 `targetBasis` 要带上 `unit_en`
- `getPublishedRecipes()` 在过滤草稿之前，对**所有**食谱跑 `assertParity`（和 `assertSlug` 放在一起）

- [ ] **Step 1: 在 `tests/recipe-view.test.ts` 加失败的测试**

```ts
describe('buildView (en)', () => {
  const none = { target: null, haves: {} };
  it('idle and butter short', () => {
    expect(buildView(cookies, none, 'en').status.text).toBe('Fill in "I have" for anything you\'re short on — several is fine. The scarcest one sets the amount.');
    const v = buildView(cookies, { target: null, haves: { 黄油: 100 } }, 'en');
    expect(v.status.text).toBe('Short on butter: everything is ×0.67');
    expect(v.equivalentText).toBe('About 20 cookies');
    expect(v.warningText).toBe("⚠️ Baking temperature and time don't scale. A smaller batch usually bakes faster, so start checking early. Recipe: 165°C / 330°F · 18–20 min");
  });
  it('pooled eggs, text rows, equivalent pan', () => {
    const v = buildView(chiffon, { target: null, haves: { [EGG_POOL_KEY]: 2 } }, 'en');
    expect(v.status.text).toBe('Short on eggs: everything is ×0.67');
    expect(v.rows[0]).toMatchObject({ baseText: '3 yolks', baseSub: '51g', outText: '2 yolks', outSub: '34g' });
    expect(v.rows[5].outText).toBe('2 whites');
    expect(v.rows[7].outText).toBe('a few drops');
    expect(v.equivalentText).toBe('About the amount for one 4.9-inch round pan');
  });
  it('singular egg counts', () => {
    const v = buildView(mixedEggs, none, 'en');
    expect(v.rows[0].baseText).toBe('1 egg');
    expect(v.rows[1].baseText).toBe('1 yolk');
  });
  it('targets', () => {
    const t4 = { type: 'round', size: 4, unit: '寸' } as const;
    const t8 = { type: 'round', size: 8, unit: '寸' } as const;
    expect(buildView(chiffon, { target: t4, haves: {} }, 'en').status.text).toBe('Scaled for 4-inch round pan: everything ×0.44');
    expect(buildView(chiffon, { target: t8, haves: { [EGG_POOL_KEY]: 2 } }, 'en').status.text)
      .toBe("Short on eggs: everything is ×0.67. Scaling for 8-inch round pan needs ×1.78, but you don't have enough");
    expect(buildView(chiffon, { target: t4, haves: { [EGG_POOL_KEY]: 2 } }, 'en').status.text).toBe('You have enough ✓ Everything ×0.44');
    expect(buildView(chiffon, { target: t8, haves: {} }, 'en').warningText).toContain('A bigger batch usually needs longer');
  });
  it('rect and loaf equivalents', () => {
    expect(buildView(rectCake, { target: null, haves: { 黄油: 64 } }, 'en').equivalentText).toBe('About the amount for one 16×8 cm rectangular pan (same proportions)');
    expect(buildView(loafBread, { target: null, haves: { 水: 120 } }, 'en').equivalentText).toBe('About the amount for one 300 g loaf pan');
  });
});
```

（文件顶部的 fixture import 补上 `mixedEggs`。）

- [ ] **Step 2: 写失败的测试 `tests/parity.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { parityProblems, assertParity } from '../src/lib/parity';
import { chiffon, cookies, mixedEggs, rectCake, loafBread } from './fixtures/recipes';

describe('zh/en parity', () => {
  it('all fixtures produce identical numbers in both languages', () => {
    for (const r of [chiffon, cookies, mixedEggs, rectCake, loafBread]) expect(parityProblems(r), r.title).toEqual([]);
  });
  it('flags a text row whose numbers differ', () => {
    const bad = { ...cookies, groups: [{ items: [{ name: '柠檬汁', text: '2 滴', text_en: 'a few drops' }] }] };
    expect(parityProblems(bad).length).toBeGreaterThan(0);
    expect(() => assertParity('bad', bad)).toThrow(/bad/);
  });
});
```

- [ ] **Step 3: 运行 `npx vitest run tests/recipe-view.test.ts tests/parity.test.ts`**。Expected: FAIL

- [ ] **Step 4: 实现**：`recipe-view.ts` 里所有文字都从 `MESSAGES[lang]` 取，材料名用 `itemName`，`text` 行用 `itemText`；然后写 `parity.ts`，接进 `getPublishedRecipes()`

- [ ] **Step 5: 运行 `npm run ci`**。Expected：全部通过（原有中文测试一条不改也通过）

- [ ] **Step 6: Commit**：`feat: English recipe view and zh/en parity guard`

---

### Task 5: 英文搜索和首页脚本

**Files:**
- Modify: `src/lib/search.ts`、`src/scripts/home-page.ts`、`tests/search.test.ts`、`tests/home-page.test.ts`

**Interfaces:**
- Consumes: `englishName`、`englishCanonicalsForQuery`、`recipeTitle`、`MESSAGES`
- Produces:
  - `buildSearchIndex(recipes, hrefFor, lang: Lang = 'zh')`：英文时，`title` 用 `title_en`，材料名用 `englishName`，合并的 key 不变（还是 `ingredientKey`），`basisLabel` 用英文
  - `searchRecipes(index, query, lang: Lang = 'zh')`：英文时：
    - 匹配词是 `[q, ...englishCanonicalsForQuery(q)]`
    - `egg` 或 `eggs` 算鸡蛋查询
    - 排序时同克数按 `localeCompare(…, 'en')`
  - `initHomePage(root)`：从 `root.dataset.lang` 读语言，`'en'` 是英文，其他情况（包括没有这个属性）都当中文。所有文字从 `MESSAGES` 取，`searchRecipes` 要传入语言。内部的"全部"标记（`data-chip="全部"`）不变

- [ ] **Step 1: 在 `tests/search.test.ts` 加失败的测试**

`cheese` 的定义里补上 `title_en: 'Cheese Cookies'`，这是补输入，不是改期望值。

```ts
describe('search (en)', () => {
  const idxEn = buildSearchIndex(
    [{ id: 'chiffon', data: chiffon }, { id: 'cookies', data: cookies }, { id: 'cheese', data: cheese }],
    id => `/bakerlab/en/recipes/${id}/`, 'en',
  );
  const names = (q: string) => searchRecipes(idxEn, q, 'en').ingredientHits.map(h => h.ingredientName);
  it('uses English names, sums split sugar, ignores case', () => {
    expect(searchRecipes(idxEn, 'Caster Sugar', 'en').ingredientHits).toEqual([
      { id: 'chiffon', title: '6-inch Chiffon Cake', href: '/bakerlab/en/recipes/chiffon/', ingredientName: 'caster sugar', grams: 70 },
    ]);
    expect(names('BUTTER')).toEqual(['butter']);
  });
  it('English synonyms and egg queries', () => {
    expect(names('icing sugar')).toEqual(['powdered sugar']);
    expect(names('whipping cream')).toEqual(['heavy cream']);
    expect(names('Eggs')).toEqual(expect.arrayContaining(['egg yolks', 'egg whites', 'beaten egg']));
  });
  it('English titles', () => {
    expect(searchRecipes(idxEn, 'cookies', 'en').titleHits.map(e => e.id)).toEqual(['cookies', 'cheese']);
  });
});
```

- [ ] **Step 2: 在 `tests/home-page.test.ts` 加失败的测试**

`cheese` 补 `title_en: 'Cheese Cookies'`。`mount` 加一个可选参数 `lang`：英文时设 `root.dataset.lang = 'en'`，索引按英文建，链接带 `/en/`。不传时行为和原来完全一样。

```ts
describe('home page controller (en)', () => {
  it('English results and empty text', () => {
    const root = mount('en');
    type(root.querySelector<HTMLInputElement>('[data-search]')!, 'butter');
    expect(root.querySelector('[data-results]')!.textContent).toContain('Recipes with "butter" (1)');
    expect(root.querySelector('[data-results]')!.textContent).toContain('butter: 150g');
    type(root.querySelector<HTMLInputElement>('[data-search]')!, 'xyz');
    expect(root.querySelector('[data-empty]')!.textContent).toBe('No recipes found for "xyz"');
  });
});
```

- [ ] **Step 3: 运行 `npx vitest run tests/search.test.ts tests/home-page.test.ts`**。Expected: FAIL

- [ ] **Step 4: 实现**

- [ ] **Step 5: 运行 `npm test`**。Expected：全部 PASS

- [ ] **Step 6: Commit**：`feat: English search and home controller`

---

### Task 6: 页面骨架、语言切换、中英文食谱页

**Files:**
- Create: `src/components/LangSwitch.astro`、`src/components/RecipePage.astro`、`src/pages/en/recipes/[id].astro`
- Modify: `src/layouts/Base.astro`、`src/pages/recipes/[id].astro`、`src/components/ScaleTable.astro`、`src/components/BakeInfo.astro`、`src/scripts/recipe-page.ts`、`src/styles/global.css`、`tests/recipe-page.test.ts`

**Interfaces:**
- Consumes: Task 3–4 的全部
- Produces:
  - `Base.astro` 的 props 是 `{ title: string; lang: Lang; path: string | null }`。它输出 `<html lang={MESSAGES[lang].htmlLang}>`。`path` 不是 `null` 时，再输出三条 `<link rel="alternate">`：
    - `hreflang="zh-CN"`，指向中文页
    - `hreflang="en"`，指向英文页
    - `hreflang="x-default"`，指向中文页

    `href` 用绝对网址：`new URL(localePath(l, path), Astro.site)`
  - `LangSwitch.astro` 的 props 是 `{ lang: Lang; path: string }`，输出：

    ```html
    <nav class="lang-switch" aria-label="{langNavLabel}">
      <b lang="zh-CN">中文</b> | <a href="{英文网址}" hreflang="en">EN</a>
    </nav>
    ```

    这是中文页面的写法；英文页面反过来：`<a href="{中文网址}" hreflang="zh-CN" lang="zh-CN">中文</a> | <b>EN</b>`
  - `RecipePage.astro` 的 props 是 `{ lang: Lang; id: string; recipe: Recipe }`，内容是现在 `[id].astro` 的主体
    - 顶部 `<div class="topbar">` 里左边是返回首页的链接，右边是 `LangSwitch`，`path` 是 `recipes/${id}/`
    - 英文页面：照片的 `alt` 用 `title_en`；分类用 `MESSAGES.en.category`；来源写成 `Adapted from ${sourcePlatform} <span lang="zh-CN">@${author}</span>`
    - 根元素是 `data-recipe-root data-lang={lang}`
  - `ScaleTable.astro`、`BakeInfo.astro` 加 `lang: Lang` prop，所有文字和材料、品牌、备注、分组名都走 `MESSAGES` 和 `recipe-text.ts`。单位下拉框的 `value` 还是 `寸` / `cm`，显示文字用 `unitCun`
  - `initRecipePage(root)` 从 `root.dataset.lang` 读语言，规则和 Task 5 一样，然后传给 `buildView`
  - 两个页面文件只负责 `getStaticPaths`（都用 `getPublishedRecipes()`）和 `<RecipePage lang=… />`
  - CSS：`.topbar` 用 flex，两端对齐，允许换行；`.bar .line` 允许换行，360px 宽时不能横向滚动

- [ ] **Step 1: 先存一份改动前的中文页面**：运行 `npm run build`，然后把 `dist/recipes/guava-matcha-macarons/index.html` 复制到 scratchpad，作为 `before.html`

- [ ] **Step 2: 在 `tests/recipe-page.test.ts` 加失败的测试**

`mount` 加一个可选参数 `lang`：英文时设 `root.dataset.lang = 'en'`。不传时和原来完全一样。

```ts
describe('recipe page controller (en)', () => {
  it('English status, egg units and reset', () => {
    const root = mount(chiffon, 'en');
    const sugar = root.querySelectorAll<HTMLInputElement>('input[data-have-key="细砂糖"]');
    type(sugar[0], '50');
    expect(root.querySelector('[data-status]')!.textContent).toBe('Short on caster sugar: everything is ×0.71');
    root.querySelector<HTMLButtonElement>('[data-reset]')!.click();
    const eggs = root.querySelectorAll<HTMLInputElement>('input[data-have-key="eggs"]');
    type(eggs[0], '2');
    expect(root.querySelector('tr[data-row="0"] [data-out]')!.textContent).toBe('2 yolks');
    root.querySelector<HTMLButtonElement>('[data-reset]')!.click();
    expect(root.querySelector('[data-status]')!.textContent).toContain('Fill in "I have"');
  });
});
```

- [ ] **Step 3: 运行 `npx vitest run tests/recipe-page.test.ts`**。Expected: FAIL

- [ ] **Step 4: 实现上面 Interfaces 里列出的全部内容**

- [ ] **Step 5: 运行 `npm run ci`**。Expected：全部通过

- [ ] **Step 6: 检查生成的页面**

```bash
EN=dist/en/recipes/guava-matcha-macarons/index.html; ZH=dist/recipes/guava-matcha-macarons/index.html
grep -c '<html lang="en"' $EN
grep -c 'Guava &amp; Matcha Macarons' $EN
grep -c 'Ingredient · Brand' $EN
grep -c 'href="/bakerlab/recipes/guava-matcha-macarons/"' $EN
grep -c 'href="/bakerlab/en/recipes/guava-matcha-macarons/"' $ZH
grep -c 'hreflang="en" href="https://weiyifei-evelyn.github.io/bakerlab/en/recipes/guava-matcha-macarons/"' $ZH
grep -c 'Unsalted, softened at room temperature' $EN
```

Expected：每一行都输出至少 `1`。`hreflang` 那一行，如果属性顺序不同，就改成分别 grep 两个属性。

- [ ] **Step 7: 确认中文页面没变**：把 `before.html` 和新的 `$ZH` 各自去掉标签后比较文字，`diff` 只能多出切换链接的"中文 | EN"。HTML 本身的差别只允许是：
  - 三条 `alternate` 链接
  - `.topbar` 和 `LangSwitch` 的结构
  - `data-lang` 属性

- [ ] **Step 8: Commit**：`feat: English recipe pages with language switch`

---

### Task 7: 中英文首页和 404

**Files:**
- Create: `src/components/HomePage.astro`、`src/pages/en/index.astro`
- Modify: `src/pages/index.astro`、`src/components/RecipeCard.astro`、`src/pages/404.astro`

**Interfaces:**
- Consumes: Task 3、5、6
- Produces:
  - `HomePage.astro` 的 props 是 `{ lang: Lang }`，内容是现在 `index.astro` 的主体
    - 顶部 `.topbar` 只放 `LangSwitch`，`path` 是 `''`
    - 根元素是 `data-home-root data-lang={lang}`
    - 搜索索引用 `buildSearchIndex(recipes, (id) => localePath(lang, \`recipes/${id}/\`), lang)`
    - 分类按钮的 `data-chip` 还是中文原值，显示文字用 `MESSAGES[lang].category`；"全部"按钮显示 `all`
  - `RecipeCard.astro` 加 `lang` prop：链接用 `localePath`，标题用 `recipeTitle`，下面一行是分类和 `basisLabel`，都按语言
  - `404.astro`：`<Base lang="zh" path={null}>`，中英文同时显示：
    - 标题：`找不到这个页面` 加 `<span lang="en">Page not found</span>`
    - 两个链接：`← 返回首页` 指向 `/bakerlab/`，`← Home` 指向 `/bakerlab/en/`

- [ ] **Step 1: 先存一份改动前的中文首页**：运行 `npm run build`，然后把 `dist/index.html` 复制到 scratchpad，作为 `before-home.html`

- [ ] **Step 2: 实现**

- [ ] **Step 3: 运行 `npm run ci`**。Expected：全部通过

- [ ] **Step 4: 检查生成的页面**

```bash
grep -c '<html lang="en"' dist/en/index.html
grep -c "Bakes I've made and tested myself\|Bakes I&#39;ve made and tested myself" dist/en/index.html
grep -c 'href="/bakerlab/en/recipes/guava-matcha-macarons/"' dist/en/index.html
grep -c '"title":"Guava &' dist/en/index.html
grep -c 'Page not found' dist/404.html
grep -c 'href="/bakerlab/en/"' dist/404.html
```

Expected：每一行都输出至少 `1`

- [ ] **Step 5: 确认中文首页没变**，方法和 Task 6 Step 7 一样

- [ ] **Step 6: Commit**：`feat: English home page and bilingual 404`

---

### Task 8: 发布前检查扩展到英文，更新文档

**Files:**
- Modify: `scripts/check-dist.ts`、`CLAUDE.md`、`README.md`

**Interfaces:**
- Consumes: `visibleChinese`（Task 1，用 `../src/lib/cjk.ts` 带扩展名导入）

- [ ] **Step 1: 扩展 `scripts/check-dist.ts`**

保留原有检查，再加三项。每项失败都要把问题列出来，用中文写清楚是哪个文件：

1. 草稿食谱的 `dist/en/recipes/<id>/` 也不能存在
2. `dist/recipes/` 和 `dist/en/recipes/` 下的食谱文件夹集合必须相同，而且每个文件夹里都有 `index.html`
3. `dist/en/` 下每个 `.html` 都要跑 `visibleChinese`，结果必须是 `null`；不是的话，列出文件名和片段

成功时的输出改成：`发布前检查通过：没有草稿，中英文页面一一对应，英文页面没有中文。`

- [ ] **Step 2: 验证**

```bash
npm run ci                                   # Expected: 通过
PUBLIC_SHOW_DRAFTS=true npx astro build && node scripts/check-dist.ts; echo "exit $?"   # Expected: 列出两个示例草稿的中文页和英文页，exit 1
```

然后临时把 `src/i18n/ui.ts` 里英文的 `reset` 改成 `清空`，运行 `npx astro build && node scripts/check-dist.ts; echo "exit $?"`。Expected：报出英文页面里的"清空"，exit 1。最后改回去，再跑一次 `npm run ci`，Expected：通过。

- [ ] **Step 3: 更新 `CLAUDE.md`**
  - 第一行改成"中英双语静态烘焙配方网站"
  - 常用命令：说明 `npm run ci` 的发布前检查现在还会检查英文页面
  - 项目结构加上：
    - 材料英文名：`src/data/ingredients-en.ts`
    - 界面文字：`src/i18n/ui.ts`
    - 英文页面：`src/pages/en/`
  - "整理成 YAML"加上这几条：
    - 每个食谱同时写英文，字段对照 `src/lib/recipe-schema.ts`
    - 材料英文名只能来自材料词典，新材料先加进 `src/data/ingredients-en.ts`
    - 品牌或平台名里有中文时，要写 `brand_en` / `platform_en`
    - YAML 一行写法 `{ … }` 里，带逗号的英文要加双引号
    - 翻译步骤时，数字、温度、时间和中文完全一致
  - 核对表加一列英文：英文标题、每样材料的英文名，以及词典里新加的词
  - 发布：中文和英文两个食谱网址都要 `curl` 出 200，才把两个链接一起发给用户

- [ ] **Step 4: `README.md`**：加一句，说明网站有英文版，地址是 `https://weiyifei-evelyn.github.io/bakerlab/en/`

- [ ] **Step 5: 运行 `npm run ci`，再运行 `git status`**。Expected：ci 通过，工作区里没有临时文件

- [ ] **Step 6: Commit**：`feat: extend dist check to English pages; document bilingual workflow`

---

### Task 9: 和用户一起上线

这一步由主会话和用户一起做，不派给子助手。

- [ ] **Step 1:** 本地运行 `npm run dev`。请用户把窗口拉到手机宽度，看两个英文页面：
  - `http://localhost:4321/bakerlab/en/`
  - `http://localhost:4321/bakerlab/en/recipes/guava-matcha-macarons/`

  请用户试：
  - 点 `中文 | EN` 来回切换
  - "you want" 后面的个数填 10
  - 黄油的 "I have" 填 100
  - 鸡蛋填 2
  - 首页搜 `butter`、`eggs`

  然后确认马卡龙的英文步骤读起来没问题。
- [ ] **Step 2:** 用户同意后，用 superpowers:finishing-a-development-branch 把 `feat/i18n` 合并进 `main`，在合并后的结果上跑 `npm run ci`，**推送前再问用户一次**
- [ ] **Step 3:** 推送后用 `gh run watch` 等发布完成，再用 `curl` 检查这四个网址，都要是 `200`：
  - 中文首页
  - 英文首页
  - 中文马卡龙页
  - 英文马卡龙页

  还要确认英文的示例草稿页是 `404`。
- [ ] **Step 4:** 把英文首页和英文马卡龙页的网址发给用户，然后停掉本地开发服务器
