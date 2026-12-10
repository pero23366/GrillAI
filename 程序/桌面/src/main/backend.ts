import { spawn, type ChildProcess } from 'node:child_process'
import path from 'node:path'
import { app } from 'electron'

let child: ChildProcess | null = null

//区分开发环境和生产环境
const serverEntry  = app.isPackaged
    ? path.join(process.resourcesPath, 'server', 'server.mjs')
    : path.join(__dirname, '..', '..', 'resources', 'server', 'server.mjs')

const toolsDir = app.isPackaged
    ? path.join(process.resourcesPath, 'tools')
    : path.join(__dirname, '..', '..', '..', '工具')

//获取到操作系统为当前用户和应用分配的安全沙盒目录
const dataDir = path.join(app.getPath('userData'), '数据')


export function start(): Promise<string> {
    return new Promise((resolve, reject) => {
        const args = [
            serverEntry,
            '--port', '0',
            '--node', process.execPath,
            '--tools-dir', toolsDir,
            '--data-dir', dataDir,
        ]

        child = spawn(process.execPath, args,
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

            const m = buf.match(/GRILL_LISTENING (\d+)/)
            if (!m || settled) return
            settled = true
            //防止循环
            clearTimeout(timer)
            resolve(`http://127.0.0.1:${m[1]}`)
        })

        child.stderr?.on('data', (c) => {
            const s = String(c)
            buf += s            // 失败线索往往只在 stderr，不并进 buf 等于没记录
            process.stderr.write(s)
        })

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