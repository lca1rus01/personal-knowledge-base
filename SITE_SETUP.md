# Mira 知识库网站

## 本地预览
需要 Node.js 22 或更高版本。在仓库根目录运行：

```sh
npm ci
npm run dev
```

浏览器打开终端显示的本地地址（默认 http://localhost:5173）。

## 发布 GitHub Pages

1. 仓库保持公开（GitHub Free）。
2. Settings → Pages → Build and deployment → Source 选择 GitHub Actions。
3. Actions → Publish knowledge base → Run workflow，选择 main。
4. 之后推送 main 即会自动构建并部署，预计地址为 https://lca1rus01.github.io/personal-knowledge-base/ 。

## 内容维护

只需提交原 Markdown 到 reading/、business-cases/ 或 industry-research/。脚本读取目录与 YAML Front Matter，自动生成首页、分类与侧边导航，无需手动修改配置。原文不被修改，构建产物 site-content/ 不入库。默认仅发布上述三类目录的 Markdown（排除 README）。

提醒：公开仓库与 Pages 的文章均可被外部访问，请避免将不希望公开的个人或公司资料写入此仓库。
