import { spawn, type ChildProcess } from 'node:child_process'
import path from 'node:path'
import { app } from 'electron'

let child: ChildProcess | null = null

//区分开发环境和生产环境
const serverExe = app.isPackaged
    ? path.join(process.resourcesPath, 'server', 'Grill.Api.exe')
    : path.join(__dirname, '..', '..', 'resources', 'server', 'Grill.Api.exe')

const toolsDir = app.isPackaged
    ? path.join(process.resourcesPath, 'tools')
    : path.join(__dirname, '..', '..', '..', '工具')

const nodeExe = app.isPackaged ? process.execPath : 'node'

//获取到操作系统为当前用户和应用分配的安全沙盒目录
const dataDir = path.join(app.getPath('userData'), '数据')

//异步处理c#子进程
export function start(): Promise<string> {
    return new Promise((resolve, reject) => {
        const args = [
            '--urls', 'http://127.0.0.1:0',
            '--node', nodeExe,
            '--tools-dir', toolsDir,
            '--data-dir', dataDir,
        ]

        child = spawn(serverExe, args,
            {
                windowsHide: true,
                env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
            }
        )

        let settled = false
        let buf = ''

        const timer = setTimeout(() => {
            if (settled) return
            settled = true
            reject(new Error(`后端 20 秒内没有报告监听地址\n${buf}`))
        }, 20_000)

        child.stdout?.setEncoding('utf8')
        child.stdout?.on('data', (chunk: string) => {
            buf += chunk

            const m = buf.match(/Now listening on:\s+(http:\/\/[^\s]+)/)
            if (!m || settled) return
            settled = true
            //防止循环
            clearTimeout(timer)
            resolve(m[1])
        })

        child.stderr?.on('data', (c) => process.stderr.write(c))

        //兜底，防止子进程异常退出
        child.on('exit', (code) => {
            child = null
            if (settled) return
            settled = true
            clearTimeout(timer)
            reject(new Error(`后端启动失败（退出码 ${code}）\n${buf}`))
        })
    })
}

export function stop(): Promise<void> {
    return new Promise((resolve) => {

        const pid = child?.pid
        child = null
        if (!pid) return resolve()

        const k = spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { windowsHide: true })
        k.on('exit', () => resolve())
        k.on('error', () => resolve())
    })
}