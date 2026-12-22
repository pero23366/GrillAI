import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useWorkSession } from './useWorkSession'
import { TICK_MS } from '@/mock/work/script'
import { planHook } from '@/api/hook'
import type { AgentEvent } from '@/api/agent'

vi.mock('@/api/hook', () => ({
    planHook: vi.fn(),
}))

const mockedPlanHook = vi.mocked(planHook)


// 和 composable 里同名常量：它是页面行为的一部分，不是实现细节
const STOP_RESET_MS = 2400

// Node 测试环境没有 sessionStorage，装一个内存版，顺便验证"存了能读回来"
function makeMemoryStorage() {
    let data: Record<string, string> = {}
    return {
        getItem: (k: string) => (k in data ? data[k] : null),
        setItem: (k: string, v: string) => { data[k] = String(v) },
        removeItem: (k: string) => { delete data[k] },
        clear: () => { data = {} },
    }
}


let s: ReturnType<typeof useWorkSession>
let listeners: ((e: AgentEvent) => void)[] = []
let startMock: ReturnType<typeof vi.fn>

// 模拟主进程推来的一条事件
function send(e: AgentEvent) {
    for (const cb of listeners) cb(e)
}


beforeEach(() => {
    vi.stubGlobal('sessionStorage', makeMemoryStorage())  // 每条用例独立的内存存储
    vi.useFakeTimers()
    vi.spyOn(console, 'warn').mockImplementation(() => { })

    listeners = []
    startMock = vi.fn(async () => ({ ok: true as const, sessionId: 'test-1' }))
        ; (globalThis as any).__DESKTOP_AGENT__ = {
            start: startMock,
            stop: vi.fn(async () => { }),
            onEvent: (cb: (e: AgentEvent) => void) => {
                listeners.push(cb)
                return () => { listeners = listeners.filter(x => x !== cb) }
            },
        }

    mockedPlanHook.mockReset()
    mockedPlanHook.mockResolvedValue({
        target: 'D:\\code\\my-app\\.codebuddy\\settings.json',
        before: '',
        after: '',
        willChange: false,
        alreadyInstalled: true,
    })


    s = useWorkSession()
    s.draft.task = '写一个测试文件'
    s.draft.projectPath = 'D:\\code\\my-app'
})


afterEach(() => {
    s?.dispose()            // 每条之后都收干净，否则假定时器会串到下一条
    delete (globalThis as any).__DESKTOP_AGENT__
    vi.unstubAllGlobals()   // 恢复 sessionStorage，别漏到别的测试文件
    vi.useRealTimers()
    vi.restoreAllMocks()
})

describe('诘作会话状态机', () => {
    it('收到 exit 0 自动收工：exitCode 是 0', async () => {
        await s.start()
        expect(s.status.value).toBe('running')

        vi.advanceTimersByTime(1100)          // 让时钟走 1 秒，验证 elapsed 有值

        send({
            type: 'stdout', sessionId: 'test-1',
            line: JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: '做完了' }] } }),
        })
        send({ type: 'exit', sessionId: 'test-1', code: 0 })

        expect(s.lines.value).toHaveLength(2)
        expect(s.status.value).toBe('exited')
        expect(s.exitCode.value).toBe(0)
        expect(s.exitLabel.value).toBe('0')
        expect(s.elapsed.value).toBeGreaterThan(0)
    })

    it('中途停止：exitCode 是 null，2.4 秒后回空白页', async () => {
        await s.start()
        vi.advanceTimersByTime(TICK_MS * 2)
        s.stop()

        expect(s.status.value).toBe('stopped')
        expect(s.exitCode.value).toBeNull()        // 不能用 0 冒充"停过"
        // 停止也要记一行账，否则纸上看不出最后发生了什么
        expect(s.lines.value.at(-1)?.tone).toBe('need')

        vi.advanceTimersByTime(STOP_RESET_MS)
        expect(s.status.value).toBe('idle')
        expect(s.lines.value).toHaveLength(0)
    })

    it('连点两次开始，只起一个会话', async () => {
        await s.start()
        await s.start()

        expect(startMock).toHaveBeenCalledTimes(1)
    })

    it('路径空着不开工，也不起定时器', async () => {
        s.draft.projectPath = '   '
        await s.start()

        await nextTick()                 // 让 watch 的 pre 队列先跑完，再断言
        expect(s.status.value).toBe('idle')
        expect(s.formError.value).toBeTruthy()
        expect(startMock).not.toHaveBeenCalled()

        vi.advanceTimersByTime(TICK_MS * 3)
        expect(s.lines.value).toHaveLength(0)
    })


    it('没跑完翻不到 05；跑完翻过去，回来时 05 变"已出"', async () => {
        s.openReport()
        expect(s.status.value).toBe('idle')        // 运行前点 05 无效

        await s.start()
        send({ type: 'exit', sessionId: 'test-1', code: 0 })

        s.openReport()
        expect(s.status.value).toBe('report')
        expect(s.reportReady.value).toBe(true)
        expect(s.steps.value[4]).toBe('现在')

        s.back()
        expect(s.status.value).toBe('exited')      // 回到"从哪来"，不是回 report
        expect(s.steps.value[4]).toBe('已出')
    })

    it('dispose 之后脚本和时钟都停', async () => {
        await s.start()
        vi.advanceTimersByTime(TICK_MS)          // 1150ms → 时钟跳 1 次
        expect(s.elapsed.value).toBe(1)

        s.dispose()
        const n = s.lines.value.length
        vi.advanceTimersByTime(TICK_MS * 20)

        expect(s.lines.value).toHaveLength(n)     // 脚本停了
        expect(s.elapsed.value).toBe(1)           // 时钟也停了
    })

    describe('输入边界：前端能判的先判，不把错误留给主进程', () => {
        it('任务空着不开工', async () => {
            s.draft.task = ''
            await s.start()
            expect(s.status.value).toBe('idle')
            expect(s.formError.value).toContain('先写一句')
            expect(startMock).not.toHaveBeenCalled()
        })

        it('路径不像盘符：说清从盘符开始', async () => {
            s.draft.projectPath = 'code/my-app'
            await s.start()
            expect(s.status.value).toBe('idle')
            expect(s.formError.value).toContain('盘符')
            expect(startMock).not.toHaveBeenCalled()
        })

        it('只写到盘符根：提示还差一层', async () => {
            s.draft.projectPath = 'D:\\'
            await s.start()
            expect(s.formError.value).toContain('还差一层')
            expect(startMock).not.toHaveBeenCalled()
        })

        it('任务里有换行：拦在命令行参数之前', async () => {
            s.draft.task = '第一行\n第二行'
            await s.start()
            expect(s.formError.value).toContain('不能换行')
            expect(startMock).not.toHaveBeenCalled()
        })

        it('没有 Hook：阻止启动并提示去配置页', async () => {
            mockedPlanHook.mockResolvedValueOnce({
                target: 'D:\\code\\my-app\\.codebuddy\\settings.json',
                before: '',
                after: '{}',
                willChange: true,
                alreadyInstalled: false,
            })

            await s.start()

            expect(s.status.value).toBe('idle')
            expect(s.formError.value).toContain('收工 Hook')
            expect(s.hookSetupRequired.value).toBe(true)
            expect(startMock).not.toHaveBeenCalled()

            vi.advanceTimersByTime(TICK_MS * 3)
            expect(s.elapsed.value).toBe(0)
            expect(s.lines.value).toHaveLength(0)
        })

        it('Hook 是旧版或路径不一致：同样阻止启动', async () => {
            mockedPlanHook.mockResolvedValueOnce({
                target: 'D:\\code\\my-app\\.codebuddy\\settings.json',
                before: '{"hooks":{"Stop":[{"hooks":[{"command":"old"}]}]}}',
                after: '{}',
                willChange: true,
                alreadyInstalled: false,
            })

            await s.start()

            expect(s.status.value).toBe('idle')
            expect(s.formError.value).toContain('收工 Hook')
            expect(s.hookSetupRequired.value).toBe(true)
            expect(startMock).not.toHaveBeenCalled()
        })

        it('检测接口失败：阻止启动，不把失败当成已安装', async () => {
            mockedPlanHook.mockRejectedValueOnce(new Error('本机服务未连接'))

            await s.start()

            expect(s.status.value).toBe('idle')
            expect(s.formError.value).toContain('收工 Hook')
            expect(s.formError.value).toContain('本机服务未连接')
            expect(s.hookSetupRequired.value).toBe(true)
            expect(startMock).not.toHaveBeenCalled()
        })

        it('Hook 已安装：正常启动，不显示安装入口', async () => {
            await s.start()

            expect(mockedPlanHook).toHaveBeenCalledWith('D:\\code\\my-app')
            expect(s.status.value).toBe('running')
            expect(s.hookSetupRequired.value).toBe(false)
            expect(startMock).toHaveBeenCalledTimes(1)
        })

        it('被拦截后修正 Hook，再点开始可以恢复启动', async () => {
            mockedPlanHook
                .mockResolvedValueOnce({
                    target: 'D:\\code\\my-app\\.codebuddy\\settings.json',
                    before: '',
                    after: '{}',
                    willChange: true,
                    alreadyInstalled: false,
                })
                .mockResolvedValueOnce({
                    target: 'D:\\code\\my-app\\.codebuddy\\settings.json',
                    before: '',
                    after: '',
                    willChange: false,
                    alreadyInstalled: true,
                })

            await s.start()
            expect(s.status.value).toBe('idle')
            expect(startMock).not.toHaveBeenCalled()

            await s.start()
            expect(s.status.value).toBe('running')
            expect(s.hookSetupRequired.value).toBe(false)
            expect(startMock).toHaveBeenCalledTimes(1)
        })

        it('网页演示模式不调用 Hook 检测，仍运行演示脚本', async () => {
            delete (globalThis as any).__DESKTOP_AGENT__

            await s.start()

            expect(mockedPlanHook).not.toHaveBeenCalled()
            expect(s.status.value).toBe('running')
            expect(s.formError.value).toBeNull()
        })
    })
})
describe('界面快照（sessionStorage）', () => {
    const SNAP_KEY = 'grill.workSession'

    it('没有快照时是初始空白页', () => {
        expect(s.hasSnapshot).toBe(false)
        expect(s.status.value).toBe('idle')
    })

    it('跑完 exited 后切走再回来：状态、账目、退出码、草稿都恢复', async () => {
        await s.start()
        send({
            type: 'stdout', sessionId: 'test-1',
            line: JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: '做完了' }] } }),
        })
        send({ type: 'exit', sessionId: 'test-1', code: 0 })
        expect(s.status.value).toBe('exited')

        s.dispose()                 // 相当于切走路由 / 关页面前落快照
        s = useWorkSession()        // 同一份 sessionStorage，相当于回来 / 刷新

        expect(s.hasSnapshot).toBe(true)
        expect(s.status.value).toBe('exited')
        expect(s.exitCode.value).toBe(0)
        expect(s.lines.value).toHaveLength(2)
        expect(s.draft.task).toBe('写一个测试文件')
        expect(s.draft.projectPath).toBe('D:\\code\\my-app')
    })

    it('快照是 running：恢复为停止态并说明已中断，不跳秒也不重启 Agent', async () => {
        await s.start()
        vi.advanceTimersByTime(1100)
        expect(s.status.value).toBe('running')
        const elapsedBefore = s.elapsed.value
        const linesBefore = s.lines.value.length

        s.dispose()
        s = useWorkSession()

        expect(s.status.value).toBe('stopped')
        expect(s.exitCode.value).toBeNull()
        expect(s.reportReady.value).toBe(false)
        expect(s.elapsed.value).toBe(elapsedBefore)
        expect(s.lines.value).toHaveLength(linesBefore + 1)
        expect(JSON.stringify(s.lines.value.at(-1))).toContain('上次会话已中断')

        const n = s.lines.value.length
        vi.advanceTimersByTime(TICK_MS * 5)
        expect(s.elapsed.value).toBe(elapsedBefore)   // 不继续跳秒
        expect(s.lines.value).toHaveLength(n)         // 不恢复假输出
        expect(startMock).toHaveBeenCalledTimes(1)    // 只有原来那一次，没有自动重开
    })

    it('已打开 report 后刷新：仍停在报告视图，back 能回到 exited', async () => {
        await s.start()
        send({ type: 'exit', sessionId: 'test-1', code: 0 })
        s.openReport()
        expect(s.status.value).toBe('report')

        s.dispose()
        s = useWorkSession()

        expect(s.status.value).toBe('report')
        expect(s.reportReady.value).toBe(true)
        s.back()
        expect(s.status.value).toBe('exited')
    })

    it('返回（again）清掉运行痕迹但保留草稿，并覆盖旧快照', async () => {
        await s.start()
        s.dispose()
        s = useWorkSession()
        expect(s.status.value).toBe('stopped')       // running 快照恢复成中断态

        s.again()
        expect(s.status.value).toBe('idle')
        expect(s.lines.value).toHaveLength(0)
        expect(s.draft.task).toBe('写一个测试文件')

        s.dispose()
        s = useWorkSession()
        expect(s.status.value).toBe('idle')
        expect(s.lines.value).toHaveLength(0)
    })

    it('损坏/旧版本快照直接忽略，回到初始空白页', () => {
        s.dispose()
        sessionStorage.setItem(SNAP_KEY, '{broken')
        s = useWorkSession()
        expect(s.hasSnapshot).toBe(false)
        expect(s.status.value).toBe('idle')
        expect(s.lines.value).toHaveLength(0)

        s.dispose()
        sessionStorage.setItem(
            SNAP_KEY,
            JSON.stringify({ v: 0, draft: { task: 'x', projectPath: 'D:\\code\\my-app' } }),
        )
        s = useWorkSession()
        expect(s.hasSnapshot).toBe(false)
        expect(s.status.value).toBe('idle')
    })
})
