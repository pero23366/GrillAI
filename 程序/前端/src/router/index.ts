import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { readTestReport, readTestStage } from '@/utils/testSession'

const loadTestSetup = () => import('@/views/TestSetupView.vue')
const loadReport = () => import('@/views/ReportPage.vue')
const loadConfigure = () => import('@/views/ConfigureView.vue')
const loadWork = () => import('@/views/WorkView.vue')
const loadBook = () => import('@/views/BookView.vue')
const loadDownload = () => import('@/views/DownloadView.vue')
const loadAbout = () => import('@/views/AboutView.vue')
const loadContact = () => import('@/views/ContactView.vue')


const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/test',
    name: 'test-setup',
    component: loadTestSetup,
    beforeEnter: () => {
      if (readTestStage() !== 'report') return true
      const saved = readTestReport()
      if (!saved) return true
      // 上次已经出了报告：点“体检”回来直接回到那份报告（同报告同页）
      return { name: 'report', params: { runId: saved.report.runId } }
    },
  },
  {
    path: '/report/:runId',
    name: 'report',
    component: loadReport,
  },
  {
    path: '/configure/:tab?',
    name: 'configure',
    component: loadConfigure,
  },
  {
    path: '/work',
    name: 'work',
    component: loadWork,
  },
  {
    path: '/book',
    name: 'book',
    component: loadBook,
  },
  {
    path: '/download',
    name: 'download',
    component: loadDownload,
  },
  {
    path: '/about',
    name: 'about',
    component: loadAbout,
  },
  {
    path: '/contact',
    name: 'contact',
    component: loadContact,
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
  },
]


const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router

// 页面挂载后空闲时调用：提前拉 JS/CSS chunk，不挂载页面、不发页面数据请求
export function prefetchViews() {
  for (const load of [
    loadTestSetup,
    loadReport,
    loadConfigure,
    loadWork,
    loadBook,
    loadDownload,
  ]) {
    void load().catch(() => { })
  }
}