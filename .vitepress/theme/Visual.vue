<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useData } from 'vitepress'
const props = defineProps<{ kind: string; encoded: string }>()
const { isDark } = useData()
const raw = computed(() => decodeURIComponent(props.encoded))
const spec = computed(() => {
  try { return JSON.parse(raw.value) } catch { return null }
})
const rows = computed(() => Array.isArray(spec.value?.data) ? spec.value.data.filter((d: any) => typeof d?.name === 'string' && typeof d.value === 'number' && Number.isFinite(d.value)).slice(0, 40) : [])
const chartValid = computed(() => ['bar','line','pie'].includes(spec.value?.type) && rows.value.length > 0 && (spec.value.type !== 'pie' || rows.value.every((d: any) => d.value >= 0)))
const host = ref<HTMLElement>()
const svg = ref('')
const error = ref('')
let chart: any
let observer: ResizeObserver | undefined
let version = 0
async function render() {
  const current = ++version
  chart?.dispose()
  chart = undefined
  observer?.disconnect()
  svg.value = ''
  error.value = ''
  try {
    if (props.kind === 'mermaid') {
      const { default: mermaid } = await import('mermaid')
      if (current !== version) return
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: isDark.value ? 'dark' : 'default', maxTextSize: 20000, suppressErrorRendering: true })
      const result = await mermaid.render('mira-' + Math.random().toString(36).slice(2), raw.value)
      if (current === version) svg.value = result.svg
    } else if (props.kind === 'chart') {
      if (!chartValid.value) throw new Error('invalid data')
      const echarts = await import('echarts')
      await nextTick()
      if (!host.value || current !== version) return
      chart = echarts.init(host.value, isDark.value ? 'dark' : undefined, { renderer: 'canvas' })
      const s = spec.value
      const color = isDark.value ? '#b2ded7' : '#0d766e'
      const series = s.type === 'pie'
        ? [{ type: 'pie', radius: ['38%', '67%'], data: rows.value, label: { show: false } }]
        : [{ type: s.type, data: rows.value.map((d: any) => d.value), itemStyle: { color }, ...(s.type === 'line' ? { smooth: false } : {}) }]
      chart.setOption({
        backgroundColor: 'transparent',
        textStyle: { fontFamily: 'system-ui, sans-serif' },
        tooltip: { trigger: s.type === 'pie' ? 'item' : 'axis', confine: true, renderMode: 'richText' },
        ...(s.type === 'pie' ? { legend: { bottom: 0, type: 'scroll' } } : {
          grid: { left: 12, right: 20, top: 20, bottom: 32, containLabel: true },
          xAxis: { type: 'category', data: rows.value.map((d: any) => d.name), axisLabel: { hideOverlap: true } },
          yAxis: { type: 'value', name: typeof s.unit === 'string' ? s.unit : '' }
        }),
        series
      })
      observer = new ResizeObserver(() => chart?.resize())
      observer.observe(host.value)
    }
  } catch {
    if (current === version) error.value = '图示暂时无法渲染，可查看下方原始内容。'
  }
}
onMounted(render)
watch([isDark, raw], render)
onBeforeUnmount(() => { ++version; observer?.disconnect(); chart?.dispose() })
</script>
<template>
  <figure class="mira-visual">
    <figcaption v-if="kind === 'chart' && spec?.title">{{ spec.title }}</figcaption>
    <div v-if="kind === 'mermaid' && svg" class="mira-diagram" v-html="svg"></div>
    <div v-if="kind === 'chart' && chartValid" ref="host" class="mira-chart" role="img" :aria-label="spec?.title || '数据图表'"></div>
    <p v-if="error" role="status">{{ error }}</p>
    <details v-if="kind === 'chart' && rows.length" class="mira-data" :open="!!error">
      <summary>查看原始数据{{ spec?.unit ? '（' + spec.unit + '）' : '' }}</summary>
      <table><thead><tr><th>项目</th><th>数值</th></tr></thead><tbody><tr v-for="(row,i) in rows" :key="i"><td>{{ row.name }}</td><td>{{ row.value }}</td></tr></tbody></table>
      <p v-if="spec?.source">{{ spec.source }}</p>
    </details>
    <details v-else class="mira-data" :open="!!error || (kind === 'mermaid' && !svg)">
      <summary>查看图示源码</summary><pre>{{ raw }}</pre>
    </details>
  </figure>
</template>
