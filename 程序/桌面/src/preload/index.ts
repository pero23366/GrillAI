import { contextBridge, ipcRenderer } from 'electron'

// 【为什么不再用 process.argv】additionalArguments 是追加到渲染进程命令行上的，
// sandboxed preload 能不能稳定读到它，依赖 Electron 版本行为（45 对这块有过改动）。
// sendSync 是官方长期支持的同步 IPC：主进程收到就立刻回值，
// 页面脚本开始执行时它已经有值了，不依赖命令行、不依赖时序。
// 这行是排查用的，确认加载成功后可以删。
console.log('[preload] loaded')

let base = ''
try {
  base = (ipcRenderer.sendSync('api:base') as string) || ''
} catch (err) {
  // 主进程没注册 handler 时不至于整个 preload 崩掉，
  // 页面会回落到 '/api'，dev 下照样能用，但会暴露「没接上」
  console.error('[preload] 读取后端地址失败', err)
}

contextBridge.exposeInMainWorld('__API_BASE__', base)
