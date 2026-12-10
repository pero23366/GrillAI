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


