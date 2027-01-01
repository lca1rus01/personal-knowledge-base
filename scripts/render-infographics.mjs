import fs from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const iconRoot = path.dirname(require.resolve('lucide-static/package.json'))
const icons = new Set(['trending-up','brain','calculator','users','settings','briefcase-business','lightbulb','target','database','package','wallet','chart-bar','network','clock','check','file-text','globe','truck','shopping-cart','shield-check','cpu','layers','book-open'])
const templates = {
  cards: 'list-grid-badge-card',
  steps: 'sequence-steps-badge-card',
  timeline: 'sequence-timeline-simple'
}
function text(value, max = 80) {
  if (typeof value !== 'string' || value.length > max || /[<>\r\n\x00-\x1f]/.test(value)) throw new Error('invalid text')
  return value
}
function validate(s) {
  if (!s || typeof s !== 'object' || !Object.hasOwn(templates, s.template) || !Array.isArray(s.items) || s.items.length < 2 || s.items.length > 8) throw new Error('invalid template or items')
  return { template: s.template, title: text(s.title, 50), desc: text(s.desc ?? '', 80), items: s.items.map(i=>({label:text(i.label, 22),desc:text(i.desc ?? '', 45),icon:icons.has(i.icon) ? i.icon : undefined})) }
}
const mdEscape = s => s.replace(/[\\\[\]]/g,'\\$&')
export async function renderInfographics(markdown, publicDir) {
  const matches = [...markdown.matchAll(/^```infographic[ \t]*\r?\n([\s\S]*?)^\`\`\`[ \t]*(?=\r?$)/gm)]
  if (!matches.length) return markdown
  const { renderToString } = await import('@antv/infographic/ssr')
  let output = markdown
  for (const match of matches) {
    try {
      if (match[1].length > 8000) throw new Error('spec too large')
      const spec = validate(JSON.parse(match[1]))
      const items = await Promise.all(spec.items.map(async item => {
        const data = { label: item.label, desc: item.desc }
        if (item.icon) {
          const svg = (await fs.readFile(path.join(iconRoot, 'icons', item.icon+'.svg'), 'utf8')).replace(/^<!--[\s\S]*?-->\s*/, '').replaceAll('currentColor', '#ffffff')
          data.icon = 'data:image/svg+xml,' + svg
        }
        return data
      }))
      const template = templates[spec.template]
      const options = {
        template, padding: 12, theme: 'light',
        data: { title: spec.title, desc: spec.desc, items },
        ...(spec.template === 'cards' ? { design: { structure: { type:'list-grid', columns:2, gap:12 }, items:[{type:'badge-card',width:180,height:96,iconSize:24,gap:10}] } } : {}),
        themeConfig: { palette: ['#2563eb','#0f766e','#7c3aed','#be185d','#b45309','#0369a1'], item: { label: {'font-size':16}, desc: {'font-size':13} } }
      }
      let svg = await renderToString(options)
      // Remove remote font stylesheets: browser renders with local system fonts.
      svg = svg.replace(/^([\s\S]*?)(?=<svg\b)/, '').replaceAll('font-family="Alibaba PuHuiTi"', 'font-family="system-ui, sans-serif"')
      // Normalize palette-derived IDs in AntV's badge template (hex colors contain '#').
      svg = svg.replace(/id="#([0-9a-fA-F]+-badge)"/g, 'id="mira-color-$1"').replace(/url\(##([0-9a-fA-F]+-badge)\)/g, 'url(#mira-color-$1)')
      if (!svg.startsWith('<svg') || /<script\b|\son\w+\s*=|(?:href|src)\s*=\s*["']https?:/i.test(svg)) throw new Error('unsafe SVG')
      const hash = createHash('sha256').update(JSON.stringify(spec)).digest('hex').slice(0,16)
      const folder = path.join(publicDir,'infographics')
      await fs.mkdir(folder,{recursive:true})
      await fs.writeFile(path.join(folder,hash+'.svg'),svg)
      const alt = [spec.title,spec.desc,...spec.items.map(i=>i.label+'：'+i.desc)].filter(Boolean).join('；')
      output = output.replace(match[0], '!['+mdEscape(alt)+'](/infographics/'+hash+'.svg)')
    } catch (e) { console.warn('Infographic fallback:', e.message) }
  }
  return output
}
