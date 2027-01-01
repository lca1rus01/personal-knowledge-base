import DefaultTheme from 'vitepress/theme'
import Visual from './Visual.vue'
import './custom.css'
export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('MiraVisual', Visual)
  }
}
