import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/home',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
  },
  //   {
  //   path: '/book',
  //   name: 'book',
  //   component: () => import('@/views/BookView.vue'), 
  // },
  // {
  //   path: '/create',
  //   name: 'create',
  //   component: () => import('@/views/CreateView.vue'),
  // },
  // {
  //   path: '/test',
  //   name: 'test',
  //   component: () => import('@/views/TestView.vue'),
  // },
  // {
  //   path: '/login',
  //   name: 'login',
  //   component: () => import('@/views/LoginView.vue'),
  // },
  // {
  //   path: '/register',
  //   name: 'register',
  //   component: () => import('@/views/RegisterView.vue'),
  // },
]


const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

export default router
