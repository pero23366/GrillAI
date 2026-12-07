import path from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { start, stop } from './backend'

let win: BrowserWindow | null = null
let quitting = false

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })
  //防止开启两个操作内核

  app.whenReady().then(boot)
  //返回promise,然后启动boot()
  app.on('window-all-closed', () => app.quit())
  app.on('before-quit', (e) => {
    if (quitting) return
    e.preventDefault()
    quitting = true
    stop().finally(() => app.quit())
  })
}
//在应用准备退出时，先拦住退出动作，
// 等c#后端 stop() 清理完再真正退出，同时用 quitting 防止重入。


let apiBase = ''

ipcMain.on('win:minimize', (e) => {
  BrowserWindow.fromWebContents(e.sender)?.minimize()
})

ipcMain.on('win:toggle-maximize', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  if (!w) return
  w.isMaximized() ? w.unmaximize() : w.maximize()
})

ipcMain.on('win:close', (e) => {
  BrowserWindow.fromWebContents(e.sender)?.close()
})

ipcMain.on('api:base', (e) => {
  e.returnValue = apiBase
})
async function boot() {
  try {
    apiBase = await start()
  } catch (err) {
    // 【为什么弹窗】双击安装的版本没有控制台。
    // 只 console.error 的话用户看到的是白屏/闪退，而你看不到任何线索。
    dialog.showErrorBox('后端启动失败', String(err))
    app.quit()
    return
  }
  createWindow(apiBase)
}

function createWindow(base: string) {
  win = new BrowserWindow({
    width: 1200,
    height: 820,
    title: '诘问 GrillAI',
    backgroundColor: '#f4efe6',   // 书的纸色，开窗瞬间不白闪
    frame: false,
    show: false,                  // 等页面渲染好再显示
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'index.js'),
      //前端页面无法直接访问 require 或 Node 全局对象，preload 是唯一通道
      contextIsolation: true,
      nodeIntegration: false,
      // 后端地址只从这里进页面，preload 读 process.argv 拿到它
      additionalArguments: [`--api-base=${base}`],
    },
  })
  //给主窗口（win）绑定的两个关键生命周期事件
  win.once('ready-to-show', () => win?.show())
  win.on('closed', () => { win = null })

  const indexHtml = app.isPackaged
    ? path.join(process.resourcesPath, 'web', 'index.html')
    : path.join(__dirname, '..', '..', '..', '前端', 'dist', 'index.html')

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url)
    }
    return { action: 'deny' }  


  })
  win.loadFile(indexHtml)
}