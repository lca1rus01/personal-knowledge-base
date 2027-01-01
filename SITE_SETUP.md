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

## 轻量富文本规范

正文使用标准 Markdown，重点观点可用 VitePress 内置的 `::: tip 标题` / `:::` 提示块。流程图用 `mermaid` 围栏（优先 flowchart TD，最多约 10 个节点）；图表用 `chart` 围栏，内容是 JSON，例如：

```chart
{"type":"bar","title":"示例","unit":"元","data":[{"name":"A","value":12},{"name":"B","value":18}],"source":"示例数据"}
```

图表支持 bar、line、pie。每条数据只有 name 和有限数值 value。完整数据可以展开查看；必须说明来源或标注假设，不根据文字凭空造数据。公式支持 MathJax。图片可放在根目录 assets/ 下，用 Markdown 路径 /assets/文件名 引用。避免在文章中写任意 HTML、Vue、JavaScript 或网络脚本。网站自行渲染可视化，普通文章不用加载图表库。示例页：/visual-demo.html。

每日归档以一份 Markdown 为唯一正文，只提交当日新文件，不重复生成网页、修改主题或扫描整个仓库。仓库公开，只归档适合公开的内容，不写个人敏感信息、公司私有数据或凭证。

## AntV 信息图

适合知识卡片、步骤与时间线。使用 `infographic` 围栏和小型 JSON，构建时由 AntV Infographic 渲染为静态 SVG（不改原文、不调用模型、不访问图标服务）；普通文章不会加载 AntV 浏览器包。只接受 cards、steps、timeline 三种模板，每图 2–8 项，label 不超过22字符、desc 不超过45字符。图标为可选的本地 Lucide 白名单，例如 trending-up、brain、calculator、users、settings、briefcase-business、lightbulb、target、database、package、wallet、network、clock、check。未指定图标时只展示文本。失败时保留原始代码块。仍保留原文说明，不能凭空增加事实。生成 SVG 为固定浅色图面，深色网站中也保持可读。
  
```infographic
{"template":"cards","title":"多元思维模型","desc":"共同分析现实问题","items":[{"label":"经济学","desc":"供需与竞争","icon":"trending-up"},{"label":"心理学","desc":"动机与偏差","icon":"brain"}]}
```

AntV Infographic（MIT）与 Lucide Static（ISC）的许可说明见 THIRD_PARTY_NOTICES.md。
