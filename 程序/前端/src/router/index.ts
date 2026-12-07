import { createRouter, createWebHashHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/test',
    name: 'test-setup',
    component: () => import('@/views/TestSetupView.vue'),
  },
  {
    path: '/report/:runId',
    name: 'report',
    component: () => import('@/views/ReportPage.vue'),
  },
  {
    path: '/configure/:tab?',
    name: 'configure',
    component: () => import('@/views/ConfigureView.vue'),
  },
  {
    path: '/work',
    name: 'work',
    component: () => import('@/views/WorkView.vue'),
  },
  {
    path: '/book',
    name: 'book',
    component: () => import('@/views/BookView.vue'),
  },
  {
    path: '/download',
    name: 'download',
    component: () => import('@/views/DownloadView.vue'),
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
