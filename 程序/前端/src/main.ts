import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import router from '@/router'
import { prefetchViews } from '@/router'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')

// 首屏渲染完后空闲时预取其他路由 chunk，避免第一次点导航卡 1–2 秒
const runPrefetch = () => prefetchViews()
if (typeof window.requestIdleCallback === 'function') {
  window.requestIdleCallback(runPrefetch, { timeout: 1500 })
} else {
  setTimeout(runPrefetch, 1200)
}