import fs from 'node:fs/promises'
import path from 'node:path'
import matter from 'gray-matter'
import { renderInfographics } from './render-infographics.mjs'

const root = process.cwd()
const dest = path.join(root, 'site-content')
const sections = [
  { dir: 'reading', label: '书籍精读' },
  { dir: 'business-cases', label: 'AI 商业案例' },
  { dir: 'industry-research', label: '行业商业拆解' }
]

async function walk(dir) {
  let entries
  try { entries = await fs.readdir(dir, { withFileTypes: true }) }
  catch (error) { if (error.code === 'ENOENT') return []; throw error }
  const result = []
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) result.push(...await walk(full))
    else if (entry.isFile() && /\.md$/i.test(entry.name) && !/^readme\.md$/i.test(entry.name)) result.push(full)
  }
  return result
}
const clean = value => String(value).replace(/[\r\n]/g, ' ').replace(/[\[\]<>]/g, '')
const slug = value => String(value).normalize('NFKC').replace(/[^\p{L}\p{N}-]+/gu, '-').replace(/^-+|-+$/g, '')
const dateString = value => value instanceof Date ? value.toISOString().slice(0, 10) : String(value || '').slice(0, 10)
const manifest = []
await fs.rm(dest, { recursive: true, force: true })
await fs.mkdir(dest, { recursive: true })
await fs.copyFile(path.join(root, 'examples/visual-demo.md'), path.join(dest, 'visual-demo.md'))
try {
  await fs.cp(path.join(root, 'assets'), path.join(dest, 'public/assets'), { recursive: true })
} catch (error) { if (error.code !== 'ENOENT') throw error }
for (const section of sections) {
  const byGroup = new Map()
  const files = await walk(path.join(root, section.dir))
  for (const full of files) {
    const raw = await fs.readFile(full, 'utf8')
    const { data, content } = matter(raw)
    const rel = path.relative(path.join(root, section.dir), full).split(path.sep)
    const group = clean(data.book || (rel.length > 1 ? rel[0].replace(/^\d+-/, '') : section.label))
    const title = clean(data.title || content.match(/^#\s+(.+)$/m)?.[1] || path.basename(full, '.md'))
    const date = dateString(data.date || path.basename(full).match(/^\d{4}-\d{2}-\d{2}/)?.[0])
    const day = Number(data.day)
    const folder = section.dir === 'reading' && rel.length > 1 ? slug(rel[0]) : slug(group)
    const name = Number.isInteger(day) && day > 0 ? 'day-' + String(day).padStart(2, '0') : slug(path.basename(full, '.md'))
    const route = '/' + section.dir + '/' + folder + '/' + name
    const output = path.join(dest, route.slice(1) + '.md')
    if (manifest.some(a => a.route === route)) throw new Error('Duplicate route: ' + route)
    await fs.mkdir(path.dirname(output), { recursive: true })
    // Original Markdown is never modified; compile supported infographic blocks in the site copy.
    await fs.writeFile(output, await renderInfographics(raw, path.join(dest, 'public')))
    const article = { section: section.dir, sectionLabel: section.label, group, title, date, day: day || null, route,
      label: day ? String(day).padStart(2,'0') + ' · ' + title : title }
    manifest.push(article)
    if (!byGroup.has(group)) byGroup.set(group, [])
    byGroup.get(group).push(article)
  }
  const groups = [...byGroup.entries()].sort((a,b) => a[1][0].route.localeCompare(b[1][0].route))
  const lines = ['---', 'title: ' + JSON.stringify(section.label), '---', '', '# ' + section.label, '']
  if (!files.length) lines.push('暂无文章。新增文档后，下次构建将自动更新。')
  for (const [group, articles] of groups) {
    lines.push('## ' + group, '')
    articles.sort((a,b) => a.date.localeCompare(b.date) || a.route.localeCompare(b.route))
    for (const a of articles) lines.push('- [' + a.label + '](' + a.route + '.md)' + (a.date ? ' — ' + a.date : ''))
    lines.push('')
  }
  await fs.mkdir(path.join(dest, section.dir), { recursive: true })
  await fs.writeFile(path.join(dest, section.dir, 'index.md'), lines.join('\n') + '\n')
}
manifest.sort((a,b) => b.date.localeCompare(a.date) || b.route.localeCompare(a.route))
await fs.writeFile(path.join(dest, 'catalog.json'), JSON.stringify(manifest, null, 2))
const home = [
  '---', 'layout: home', 'title: 首页', 'hero:', '  name: Mira 知识库',
  '  text: 阅读、思考与实践', '  tagline: 每日积累的书籍精读、商业案例与行业研究。',
  '  actions:', '    - theme: brand', '      text: 开始阅读', '      link: /reading/',
  ...(manifest[0] ? ['    - theme: alt', '      text: 最新文章', '      link: ' + manifest[0].route + '.md'] : []),
  'features:',
  '  - title: 书籍精读', '    details: 社会认知、思维模型与决策实践。', '    link: /reading/',
  '  - title: AI 商业案例', '    details: 真实产品、商业化与独立开发。', '    link: /business-cases/',
  '  - title: 行业商业拆解', '    details: 从真实行业理解商业闭环。', '    link: /industry-research/',
  '---', '', '<div class="home-articles">', '', '## 最近更新', '', '[阅读组件示例](/visual-demo.md)', '',
  ...manifest.slice(0, 8).map(a => '- [' + a.title + '](' + a.route + '.md) — ' + a.date + ' · ' + a.group),
  '', '</div>', ''
]
await fs.writeFile(path.join(dest, 'index.md'), home.join('\n'))
console.log('Generated ' + manifest.length + ' articles.')
