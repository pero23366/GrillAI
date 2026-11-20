import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/book',
    name: 'book',
    component: () => import('@/views/BookView.vue'),
  },
  {
    path: '/create',
    name: 'create',
    component: () => import('@/views/CreateView.vue'),
  },
  {
    path: '/test',
    name: 'test',
    component: () => import('@/views/TestView.vue'),
  },
  {
    path: '/report',
    name: 'report-setup',
    component: () => import('@/views/report/ReportSetupView.vue'),
  },
  {
    path: '/report/results/:runId',
    name: 'report-result',
    component: () => import('@/views/report/ReportResultView.vue'),
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/RegisterView.vue'),
  },
]


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
