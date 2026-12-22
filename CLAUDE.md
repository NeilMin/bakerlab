# BakerLab 项目说明

中英双语静态烘焙配方网站（Astro + TypeScript），发布在 GitHub Pages：中文 `https://weiyifei-evelyn.github.io/bakerlab/`，英文 `https://weiyifei-evelyn.github.io/bakerlab/en/`。仓库和网站都是**公开**的。

## 常用命令

- `npm run dev`：本地开发（草稿食谱可见）
- `npm test`：Vitest 测试
- `npm run ci`：测试（含照片元数据、孤儿照片检查）+ `astro check` + 生成网站 + `scripts/check-dist.ts`（确认 dist 里没有草稿、中英文食谱页一一对应、英文页面里没有中文），发布前必须通过
- `node scripts/prepare-photo.ts <输入照片> <slug>`：处理成品照，写出 `src/assets/recipes/<slug>.jpg`

## 项目结构

- 食谱：`src/content/recipes/<slug>.yaml`（格式见 `src/lib/recipe-schema.ts`，可参考 `example-*.yaml`）
- 照片：`src/assets/recipes/<slug>.jpg`，文件名必须和食谱 id 一致
- 材料同义词：`src/data/synonyms.ts`
- 材料英文名：`src/data/ingredients-en.ts`
- 界面文字：`src/i18n/ui.ts`
- 样式：`src/styles/` 下 4 个文件——`base.css`（颜色、字体、桌面和纸）、`home.css`、`recipe.css`、`motion.css`（翻页、放照片、减少动态效果）。字体用 `@fontsource` 自托管，不连 Google Fonts。中文字体（Long Cang、Noto Serif SC）在生成网站后由 `scripts/subset-fonts.ts` 按网站用到的字裁剪，输出 `dist/fonts/`；所以 `npm run dev` 里中文会显示成系统字体，看效果要用 `npm run build` + `npm run preview`。CSS 里新加手写体（`var(--hand)`）的地方，要把选择器加进 `src/lib/font-subset.ts` 的 `HAND_SELECTORS`（有测试检查）
- 步骤打勾和计时器：`src/scripts/steps.ts`、`src/scripts/timers.ts`（识别步骤里的时长在 `src/lib/durations.ts`，只认分钟和小时）
- 英文页面：`src/pages/en/`
- 计算逻辑都在 `src/lib/` 的纯函数里，有测试

## 添加 / 修改 / 删除食谱

用户会发来截图、文字或笔记，可能还有品牌、成品照和来源。用户给的就是最终版。修改和删除走同样的流程。删除食谱时，同时删除 `src/assets/recipes/<slug>.jpg`（没有对应食谱的照片会让 CI 失败）。

1. **收材料**：用户的截图和**原始照片**都先放进 `intake/`。这个目录已加入 gitignore，**不提交**。
2. **整理成 YAML**：
   - 材料名用标准叫法；需要新同义词时更新 `src/data/synonyms.ts`
   - 每个食谱同时写英文，字段对照 `src/lib/recipe-schema.ts`
   - 材料英文名只能来自材料词典，新材料先加进 `src/data/ingredients-en.ts`
   - 品牌或平台名里有中文时，要写 `brand_en` / `platform_en`
   - YAML 一行写法 `{ … }` 里，带逗号的英文要加双引号
   - 翻译步骤时，数字、温度、时间和中文完全一致
   - 来源是小红书时，写 `platform_en: RedNote`
   - `title_en` 里不要有 "(Sample)"（和"示例"的规则对应）
   - `text_en` 的数字要和 `text` 完全一致，否则一致性检查（parity）会让构建失败
   - `steps_en` / `note_en` / `notes_en` 里提到材料时，一律用词典里的英文名（`src/data/ingredients-en.ts`），例如写 granulated sugar，不写 caster sugar
   - 英文用美式英语（baking sheet、plastic wrap、powdered sugar 这类）
   - 英文里的温度写成 `300°F (150°C)`：烤箱温度的华氏取最接近的 5°F，食物温度的华氏取最接近的 1°F。食谱里仍然存摄氏，不变
   - 英文里的长度先写英寸，再在括号里写厘米，例如 `about 1/3 inch (0.8–1 cm)`
   - 全部换成克
   - 看不清的数字，以及"杯""勺""个"之类的单位，**问用户，不要猜**
   - 体积换成克的地方（如 ml 换 g）列出来，请用户确认
   - 原食谱用华氏度时，换成摄氏度存
   - 加热方式：烤箱写 `bake`（每段要写温度）；蒸写 `steam`（每段只写 `time`/`time_en`，可加 `note`/`note_en`，不写温度）；不用火的（免烤甜品等）两个都不写，页面就不显示这一栏。`bake` 和 `steam` 不能同时写
   - 来源链接去掉 `?` 后面的跟踪参数；来源用"改编自"注明，步骤用自己的话写
   - **每个蛋类材料（全蛋/全蛋液/蛋黄/蛋白）都必须写 `egg: whole|yolk|white` 和 `grams`**，否则鸡蛋合并和个数换算会悄悄失效。原文写"3 个蛋黄"这类明确个数，可以按 50/17/33 g（全蛋/蛋黄/蛋白）换算，并列进核对表请用户确认；只有"几个"这类含糊的数量才必须问
   - 新食谱不写 `draft` 字段（或写 `draft: false`），标题里不要有"（示例）"，`added` 填今天的日期。`example-*.yaml` 都是草稿，**不要原样复制**
   - 文件名（也就是网址里的 id）用英文或拼音 slug，格式 `^[a-z0-9]+(-[a-z0-9]+)*$`，不能用中文或大写
3. **核对**：在终端列出核对表（材料、克数、品牌、缩放基准、烤温和时间，或蒸的时间），再加一列英文：英文标题、每样材料的英文名，以及词典里新加的词。**用户确认或修改后才写文件**。
4. **处理照片**：只能用 `node scripts/prepare-photo.ts <输入照片> <slug>`。它会转 HEIC、按 EXIF 方向转正、长边缩到不超过 2000px，并去掉全部元数据（EXIF、GPS、XMP、IPTC），写完还会重新检查。只有这个脚本的输出才能放进 `src/assets/recipes/`，不要手工复制照片进去（`npm run ci` 会检查元数据，也会检查有没有没对应食谱的孤儿照片）。
5. **发布**：
   - 先跑 `npm run ci`；用户想看的话先在本地预览
   - 提交并推送到 `main`，用 `gh run watch` 等发布完成，再对中文和英文两个食谱网址分别运行 `curl -s -o /dev/null -w '%{http_code}' <食谱网址>`，**两个都输出 200 之后**才把两个链接一起发给用户

## 草稿

`draft: true` 的食谱只在 `npm run dev` 或设置了 `PUBLIC_SHOW_DRAFTS=true` 时显示，正式网站上看不到。`PUBLIC_SHOW_DRAFTS` 只用于本地检查，发布流程里绝不设置。

## 绝不提交

- 小红书截图、原始照片、`intake/` 目录
- 任何带 EXIF 或位置信息的照片
- 任何私人信息（仓库是公开的）
