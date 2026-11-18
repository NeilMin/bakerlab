# BakerLab

我的烘焙食谱库，一个中英双语静态网站：`https://weiyifei-evelyn.github.io/bakerlab/`

网站有英文版：`https://weiyifei-evelyn.github.io/bakerlab/en/`

- 每个食谱页都能按模具、份量或"我家有"的材料自动缩放
- 首页可以按食谱名或食材搜索

## 食谱怎么加进来

食谱不在网页上编辑，而是在 Claude Code 里完成：发截图和成品照，Claude 整理成 YAML、处理照片（去掉所有元数据）、核对后发布。完整流程和规则见 [`CLAUDE.md`](./CLAUDE.md)。

## 本地开发

```bash
npm install
npm run dev   # 本地开发
npm test      # 测试
npm run ci    # 测试 + 类型检查 + 生成网站
```

技术栈：Astro、TypeScript、Vitest，通过 GitHub Actions 发布到 GitHub Pages。
