// src/api/base.ts
// 【为什么有这个文件】
// 后端地址目前散在 request.ts 和 system.ts 两处，各写了一遍同样的表达式。
// Electron 里端口是运行时由内核分配的，只能靠 preload 注入 window.__API_BASE__。
// 两处分开改，迟早漏一处 —— 漏的那处会打到 file:///api/xxx，桌面版表现为「后端未连接」。
// 所以「后端地址从哪来」只留这一份判断，别的文件只 import。

// 【为什么把 window 上的值放最前】
// 优先级 = preload 注入 > 构建期环境变量 > dev 的相对路径。
// dev 时 preload 不存在，自动落到 '/api'，继续被 vite proxy 转发到 5000。
const runtime = (window as any).__API_BASE__ as string | undefined

// 【为什么用 || 而不是 ??】
// 三个值都可能是空串：VITE_API_BASE_URL= 这种「定义了但为空」的情况，
// ?? 只在 null/undefined 时兜底，会让 baseURL 变成 ''，
// axios 把空 baseURL 当「相对当前页」，在 file:// 下就是 file:///api/health。
// || 保证空串也继续往下兜，最后一定落到 '/api'。
export const API_BASE: string =
  runtime ?`${runtime.replace(/\/$/, '')}/api` : import.meta.env.VITE_API_BASE_URL || '/api'
