import fs from 'node:fs'
import path from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell, type OpenDialogOptions } from 'electron'
import { start, stop } from './backend'
import { createAgentRunner, type AgentEvent } from './agentRunner'
import { openInstallTerminal } from './installer'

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
    agent.disposeAll()
    stop().finally(() => app.quit())
  })
}
//在应用准备退出时，先拦住退出动作，
// 等c#后端 stop() 清理完再真正退出，同时用 quitting 防止重入。


let apiBase = ''

// 主进程只管选窗口推；窗口可能已经关了
const agent = createAgentRunner((event: AgentEvent) => {
  if (!win || win.isDestroyed()) return
  win.webContents.send('agent:event', event)
})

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

ipcMain.handle('work:read-checks', (_e, projectPath: unknown) => {
  if (typeof projectPath !== 'string' || !projectPath.trim()) {
    return { first: null, final: null, reason: '项目路径是空的' }
  }

  const dir = path.join(path.resolve(projectPath), '.grill')      // 目录固定，不接受 -- 之类的入口
  const read = (name: string) => {
    try { return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')) }
    catch { return null }                                           // 文件不在 / 没写完 / 不是 JSON：一律当没有
  }

  const first = read('check-first.json')
  const final = read('check-final.json')
  return {
    first,
    final,
    // 一份都没有时，把原因带回去 —— 页面要据此说"没记录"，而不是"全部通过"
    reason: first || final ? null : '这个项目没有 .grill 记录',
  }
})

ipcMain.handle('agent:start', (_e, input: unknown) => {
  const { projectPath, prompt } = (input ?? {}) as { projectPath?: unknown; prompt?: unknown }
  if (typeof projectPath !== 'string' || typeof prompt !== 'string') {
    return { ok: false, message: '参数不对' }
  }
  try {
    return { ok: true, ...agent.start({ projectPath, prompt }) }
  } catch (e) {
    // 抛出去会被 Electron 包成 "Error invoking remote method"，前端没法直接显示
    return { ok: false, message: e instanceof Error ? e.message : String(e) }
  }
})

ipcMain.handle('agent:stop', (_e, sessionId: unknown) => {
  if (typeof sessionId === 'string') agent.stop(sessionId)
})

// 只复制命令 + 打开 PowerShell；命令由主进程白名单决定
ipcMain.handle('install:open-terminal', (_e, id: unknown) => openInstallTerminal(id))

// 图形化选项目文件夹：选中返回绝对路径，取消返回 null。
// 页面拿不到 dialog / fs，只能传一个可选的默认路径提示。
ipcMain.handle('folder:pick', async (e, defaultPath: unknown) => {
  //找到发起调用的父窗口
  const parent = BrowserWindow.fromWebContents(e.sender)
  //配置原生对话框
  const options: OpenDialogOptions = {
    title: '选择项目文件夹',
    properties: ['openDirectory'],
  }
  //校验并设置默认目录
  if (typeof defaultPath === 'string' && defaultPath.trim()) {
    const candidate = defaultPath.trim()
    try {
      if (fs.statSync(candidate).isDirectory()) options.defaultPath = candidate
    } catch {
      // 路径不存在就不传默认目录，让系统自己回到上次位置
    }
  }
  //显示对话框
  // 挂在调用窗口上：对话框是模态的，不会跑到主窗口后面
  const result = parent
    ? await dialog.showOpenDialog(parent, options)
    : await dialog.showOpenDialog(options)

  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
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