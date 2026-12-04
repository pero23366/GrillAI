import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'
const repoRoot = fileURLToPath(new URL('../../', import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // 第三个参数传 '' 表示加载全部变量，不只是 VITE_ 开头的
  const env = loadEnv(mode, process.cwd(), '')

  return {
    base: './',
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@book': fileURLToPath(new URL('../../数据/book', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      fs: {
        // 默认只放行项目目录；数据在仓库根，得显式放行
        allow: [repoRoot],
      },
      proxy: {
        // 前端请求 /api/xxx -> 转发到 http://localhost:5000/api/xxx
        // 后端若没有 /api 前缀，取消下面 rewrite 那行注释
        '/api': {
          target: env.VITE_PROXY_TARGET || 'http://localhost:5000',
          changeOrigin: true,
          // rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  }
})
