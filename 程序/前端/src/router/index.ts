import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/configure',
    name: 'configure',
    component: () => import('@/views/ConfigureView.vue'),
  },
  {
    path: '/grill',
    name: 'grill-setup',
    component: () => import('@/views/grill/GrillSetupView.vue'),
  },
  {
    path: '/grill/report/:runId',
    name: 'grill-report',
    component: () => import('@/views/grill/GrillReportView.vue'),
  },
  {
    path: '/book',
    name: 'book',
    component: () => import('@/views/BookView.vue'),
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
  {
  path: '/:pathMatch(.*)*',
  name: 'not-found',
  component: () => import('@/views/NotFoundView.vue'),
},
]


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
