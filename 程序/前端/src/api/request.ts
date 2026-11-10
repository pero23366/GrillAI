import axios, { type AxiosError, type AxiosRequestConfig } from 'axios'
import router from '@/router'
import type { ApiResponse } from './types'

const TOKEN_KEY = 'grillai_token'

/** token 的统一读写入口，页面里不要直接碰 localStorage */
export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

/* ---------- 请求拦截器：统一带上 token ---------- */
request.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/* ---------- 响应拦截器：只管错误，不动数据形状 ---------- */
request.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse>) => {
    const status = error.response?.status
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED' ? '请求超时，请稍后再试' : '网络异常，请检查后端是否已启动')

    if (status === 401) {
      tokenStorage.clear()
      if (router.currentRoute.value.name !== 'login') {
        router.push({ name: 'login' })
      }
    }

    return Promise.reject(new Error(message))
  },
)

/** 把 { code, message, data } 拆成 data；非包装结构原样返回 */
function unwrap<T>(body: ApiResponse<T> | T): T {
  if (body !== null && typeof body === 'object' && 'code' in (body as object)) {
    const boxed = body as ApiResponse<T>
    if (boxed.code !== 0) {
      throw new Error(boxed.message || '请求失败')
    }
    return boxed.data
  }
  return body as T
}

export async function httpGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await request.get<ApiResponse<T> | T>(url, config)
  return unwrap<T>(res.data)
}

export async function httpPost<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await request.post<ApiResponse<T> | T>(url, data, config)
  return unwrap<T>(res.data)
}

export async function httpPut<T>(
  url: string,
  data?: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const res = await request.put<ApiResponse<T> | T>(url, data, config)
  return unwrap<T>(res.data)
}

export async function httpDelete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const res = await request.delete<ApiResponse<T> | T>(url, config)
  return unwrap<T>(res.data)
}

export default request
