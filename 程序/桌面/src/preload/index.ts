import { contextBridge, ipcRenderer } from 'electron'

const PREFIX = '--api-base='
const arg = process.argv.find((a) => a.startsWith(PREFIX))
const base = arg ? arg.slice(PREFIX.length) : ''

contextBridge.exposeInMainWorld('__API_BASE__', base)
//桌面版比网页版多一条自绘标题栏，
contextBridge.exposeInMainWorld('__IS_DESKTOP__', true)

contextBridge.exposeInMainWorld('windowControl', {
  minimize: () => ipcRenderer.send('win:minimize'),
  toggleMaximize: () => ipcRenderer.send('win:toggle-maximize'),
  close: () => ipcRenderer.send('win:close'),
})

// 只开一个口的形状：给路径、拿两份记录。页面依旧拿不到 fs / ipcRenderer
contextBridge.exposeInMainWorld('__DESKTOP_CHECKS__', {
  read: (projectPath: string) => ipcRenderer.invoke('work:read-checks', projectPath),
})

// 接上 Agent：页面只拿得到这三个窄方法，拿不到 ipcRenderer / child_process
contextBridge.exposeInMainWorld('__DESKTOP_AGENT__', {
  start: (payload: { projectPath: string; prompt: string }) =>
    ipcRenderer.invoke('agent:start', payload),

  stop: (sessionId: string) =>
    ipcRenderer.invoke('agent:stop', sessionId),

  // 清理监听
  // 只把 payload 交出去，不把整个 event（里面带 sender）漏给页面
  onEvent: (cb: (event: unknown) => void) => {
    const listener = (_e: unknown, payload: unknown) => cb(payload)
    ipcRenderer.on('agent:event', listener)
    return () => ipcRenderer.removeListener('agent:event', listener)
  },
})

// 安装入口：页面只拿得到 openTerminal(id)，拿不到剪贴板与终端
contextBridge.exposeInMainWorld('__DESKTOP_INSTALL__', {
  openTerminal: (id: string) => ipcRenderer.invoke('install:open-terminal', id),
})

// 选文件夹：页面只拿得到 pick(defaultPath?)，拿不到 dialog / fs
contextBridge.exposeInMainWorld('__DESKTOP_FOLDER__', {
  pick: (defaultPath?: string) => ipcRenderer.invoke('folder:pick', defaultPath ?? ''),
})
