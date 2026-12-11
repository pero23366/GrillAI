import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useWorkSession } from './useWorkSession'
import { TICK_MS } from '@/mock/work/script'

// 和 composable 里同名常量：它是页面行为的一部分，不是实现细节
const STOP_RESET_MS = 2400

let s: ReturnType<typeof useWorkSession>

beforeEach(() => {
    vi.useFakeTimers()
    // 在组件外调用 useWorkSession 时，onBeforeUnmount 只会打个提示，不影响断言
    vi.spyOn(console, 'warn').mockImplementation(() => { })
    s = useWorkSession()
})

afterEach(() => {
    s?.dispose()            // 每条之后都收干净，否则假定时器会串到下一条
    vi.useRealTimers()
    vi.restoreAllMocks()
})

describe('诘作会话状态机', () => {
    it('跑完 8 行自动收工：exitCode 是 0', () => {
        s.start()
        expect(s.status.value).toBe('running')

        vi.advanceTimersByTime(TICK_MS * 8)

        expect(s.lines.value).toHaveLength(8)
        expect(s.status.value).toBe('exited')
        expect(s.exitCode.value).toBe(0)
        expect(s.exitLabel.value).toBe('0')
        expect(s.elapsed.value).toBeGreaterThan(0)
    })

    it('中途停止：exitCode 是 null，2.4 秒后回空白页', () => {
        s.start()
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

    it('连点两次开始，只起一个会话', () => {
        s.start()
        s.start()
        vi.advanceTimersByTime(TICK_MS)

        expect(s.lines.value).toHaveLength(1)
    })

    it('路径空着不开工，也不起定时器', async () => {
        s.draft.projectPath = '   '
        s.start()

        await nextTick()                 // 让 watch 的 pre 队列先跑完，再断言
        expect(s.status.value).toBe('idle')
        expect(s.formError.value).toBeTruthy()

        vi.advanceTimersByTime(TICK_MS * 3)
        expect(s.lines.value).toHaveLength(0)
    })


    it('没跑完翻不到 05；跑完翻过去，回来时 05 变"已出"', () => {
        s.openReport()
        expect(s.status.value).toBe('idle')        // 运行前点 05 无效

        s.start()
        vi.advanceTimersByTime(TICK_MS * 8)

        s.openReport()
        expect(s.status.value).toBe('report')
        expect(s.reportReady.value).toBe(true)
        expect(s.steps.value[4]).toBe('现在')

        s.back()
        expect(s.status.value).toBe('exited')      // 回到"从哪来"，不是回 report
        expect(s.steps.value[4]).toBe('已出')
    })

    it('dispose 之后脚本和时钟都停', () => {
        s.start()
        vi.advanceTimersByTime(TICK_MS)          // 1150ms → 时钟跳 1 次
        expect(s.elapsed.value).toBe(1)

        s.dispose()
        const n = s.lines.value.length
        vi.advanceTimersByTime(TICK_MS * 20)

        expect(s.lines.value).toHaveLength(n)     // 脚本停了
        expect(s.elapsed.value).toBe(1)           // 时钟也停了
    })

})
