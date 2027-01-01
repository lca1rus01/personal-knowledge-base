import { defineConfig } from 'vitepress'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

type Article = { section: string; group: string; title: string; label: string; date: string; route: string }
const articles: Article[] = JSON.parse(readFileSync(resolve('site-content/catalog.json'), 'utf8'))
const sections = [
  { dir: 'reading', label: '书籍精读' },
  { dir: 'business-cases', label: 'AI 商业案例' },
  { dir: 'industry-research', label: '行业商业拆解' }
]
const sidebar: Record<string, any[]> = {}
for (const section of sections) {
  const groups = new Map<string, Article[]>()
  for (const a of articles.filter(a => a.section === section.dir)) {
    if (!groups.has(a.group)) groups.set(a.group, [])
    groups.get(a.group)!.push(a)
  }
  const sorted = [...groups.entries()].sort((a,b) => a[1][0].route.localeCompare(b[1][0].route))
  sidebar['/' + section.dir + '/'] = [
    { text: section.label + ' · 全部文章', link: '/' + section.dir + '/' },
    ...sorted.map(([text, entries]) => ({ text, collapsed: false, items: entries.sort((a,b) => a.date.localeCompare(b.date) || a.route.localeCompare(b.route)).map(a => ({ text: a.label, link: a.route })) }))
  ]
}
export default defineConfig({
  title: 'Mira 知识库',
  description: '书籍精读、商业案例与行业研究',
  lang: 'zh-CN',
  base: process.env.GITHUB_ACTIONS === 'true' ? '/personal-knowledge-base/' : '/',
  srcDir: 'site-content',
  outDir: '.vitepress/dist',
  cleanUrls: false,
  markdown: {
    math: true,
    config(md) {
      const defaultFence = md.renderer.rules.fence!
      md.renderer.rules.fence = (tokens, idx, options, env, self) => {
        const token = tokens[idx]
        const kind = token.info.trim().split(/\s+/)[0]
        if (kind !== 'mermaid' && kind !== 'chart') return defaultFence(tokens, idx, options, env, self)
        // Only pass inert encoded text through to the Vue template.
        const encoded = encodeURIComponent(token.content).replace(/'/g, '%27')
        return '<MiraVisual kind="' + kind + '" encoded="' + encoded + '" />\n'
      }
    }
  },
  themeConfig: {
    nav: [{ text: '首页', link: '/' }, ...sections.map(s => ({ text: s.label, link: '/' + s.dir + '/' }))],
    sidebar,
    search: { provider: 'local', options: { locales: { root: { translations: { button: { buttonText: '搜索文章', buttonAriaLabel: '搜索文章' }, modal: { noResultsText: '没有找到相关内容', resetButtonTitle: '清空搜索', footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' } } } } } } },
    outline: { level: [2, 3], label: '文章目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    darkModeSwitchLabel: '切换主题',
    sidebarMenuLabel: '文章导航',
    returnToTopLabel: '返回顶部',
    socialLinks: [{ icon: 'github', link: 'https://github.com/lca1rus01/personal-knowledge-base' }],
    footer: { message: 'Mira Knowledge Base', copyright: '持续阅读，持续实践' }
  }
})
