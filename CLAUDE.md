# BakerLab 项目说明

中文静态烘焙配方网站（Astro + TypeScript），发布在 GitHub Pages：`https://weiyifei-evelyn.github.io/bakerlab/`。仓库和网站都是**公开**的。

## 常用命令

- `npm run dev`：本地开发（草稿食谱可见）
- `npm test`：Vitest 测试
- `npm run ci`：测试 + `astro check` + 生成网站，发布前必须通过
- `node scripts/prepare-photo.ts <输入照片> <slug>`：处理成品照，写出 `src/assets/recipes/<slug>.jpg`

## 项目结构

- 食谱：`src/content/recipes/<slug>.yaml`（格式见 `src/lib/recipe-schema.ts`，可参考 `example-*.yaml`）
- 照片：`src/assets/recipes/<slug>.jpg`，文件名必须和食谱 id 一致
- 材料同义词：`src/data/synonyms.ts`
- 计算逻辑都在 `src/lib/` 的纯函数里，有测试

## 添加 / 修改 / 删除食谱

用户会发来截图、文字或笔记，可能还有品牌、成品照和来源。用户给的就是最终版。修改和删除走同样的流程。

1. **收材料**：用户的截图放进 `intake/`。这个目录已加入 gitignore，**不提交**。
2. **整理成 YAML**：
   - 材料名用标准叫法；需要新同义词时更新 `src/data/synonyms.ts`
   - 全部换成克
   - 看不清的数字，以及"杯""勺""个"之类的单位，**问用户，不要猜**
   - 体积换成克的地方（如 ml 换 g）列出来，请用户确认
   - 原食谱用华氏度时，换成摄氏度存
   - 来源链接去掉 `?` 后面的跟踪参数；来源用"改编自"注明，步骤用自己的话写
   - 文件名（也就是网址里的 id）用英文或拼音 slug，格式 `^[a-z0-9]+(-[a-z0-9]+)*$`，不能用中文或大写
3. **核对**：在终端列出核对表（材料、克数、品牌、缩放基准、烤温和时间）。**用户确认或修改后才写文件**。
4. **处理照片**：只能用 `node scripts/prepare-photo.ts <输入照片> <slug>`。它会转 HEIC、按 EXIF 方向转正、长边缩到不超过 2000px，并去掉全部元数据（EXIF、GPS、XMP、IPTC），写完还会重新检查。不要手工复制照片进 `src/assets/`。
5. **发布**：
   - 先跑 `npm run ci`；用户想看的话先在本地预览
   - 提交并推送到 `main`，用 `gh run watch` 等发布完成，再把食谱网址发给用户

## 草稿

`draft: true` 的食谱只在 `npm run dev` 或设置了 `PUBLIC_SHOW_DRAFTS=true` 时显示，正式网站上看不到。`PUBLIC_SHOW_DRAFTS` 只用于本地检查，发布流程里绝不设置。

## 绝不提交

- 小红书截图、原始照片、`intake/` 目录
- 任何带 EXIF 或位置信息的照片
- 任何私人信息（仓库是公开的）
