import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import type { AgentLine, WorkSession, WorkStatus } from '@/types/work'
import { DEMO, buildScript, playScript } from '@/mock/work/script'
import { FOLIO, NOTE, SAY, SAY_ERROR, stepStates } from '@/mock/work/work'
import { startAgent, stopAgent, onAgentEvent, hasAgent, type AgentEvent } from '@/api/agent'
import { adaptLine } from '@/components/work/agent/adapt'
import { checkProjectPath, readProject } from '@/utils/projectPath'
import { checkWorkTask } from '@/utils/workTask'
import { planHook } from '@/api/hook'

// 停止后回空白页的等待时间。V3 定的 2.4 秒：够看见"已停止"那一行，又不至于卡着不动
const STOP_RESET_MS = 2400

export function useWorkSession() {
    // ---------- 表单：只有这两个字段是用户写的 ----------
    // 这个接口不是重复劳动：DEMO 是 as const，字段会被推成字面量类型
    //（projectPath 的类型是 "D:\\code\\my-app"），不显式放宽，
    //  draft.projectPath = '别的路径' 全都编译不过
    interface WorkDraft {
        task: string
        projectPath: string
    }

    // reactive 是为了 <input v-model="draft.task"> 能直接绑，不用再包一层 ref
    const draft = reactive<WorkDraft>({
        task: '',
        projectPath: readProject(),
    })

    // ---------- 状态 ----------
    const status = ref<WorkStatus>('idle') // 页面唯一的状态源，CSS 类也是它
    const lines = ref<AgentLine[]>([])     // 已经吐出来的账目
    const elapsed = ref(0)                 // 秒
    const exitCode = ref<number | null>(null) // null = 没跑完，不要用 0 冒充
    const sessionId = ref<string>(DEMO.sessionId)  // 真机由主进程给，这里先用演示值
    const startedAt = ref('--:--')
    const reportReady = ref(false)         // 这一次有没有可看的报告
    const formError = ref<string | null>(null) // 路径空掉时的那句红字 
    // 从 05 翻回来要回到哪一页。不能直接用 status —— 它此刻就是 report
    const workStatus = ref<WorkStatus>('idle')
    // 真会话 id：事件靠它过滤，别让上一个会话的尾巴飘进这一页
    const liveId = ref<string | null>(null)
    // stderr 先攒着：它不是账目，只在收工异常时一起说
    let stderrBuf = ''


    // 要清的定时器：时钟、停止后的回退
    let cancelScript: (() => void) | null = null
    let clock: ReturnType<typeof setInterval> | null = null
    let resetTimer: ReturnType<typeof setTimeout> | null = null

    // ---------- 派生 ----------
    // 组件要的"这一次的会话"，字段全部从这里取，桌宠念的数字也不例外
    const session = computed<WorkSession>(() => ({
        sessionId: sessionId.value,
        projectPath: draft.projectPath.trim(),
        task: draft.task.trim(),
        startedAt: startedAt.value,
        elapsed: elapsed.value,
        exitCode: exitCode.value,
        runId: DEMO.runId, // 真接后端后由 POST /reports 返回
    }))

    const steps = computed(() => stepStates(status.value, reportReady.value)) // 五格状态词
    const folio = computed(() => FOLIO[status.value])                         // 页码
    const say = computed(() => (formError.value ? SAY_ERROR : SAY[status.value])) // 桌宠台词
    const note = computed(() => NOTE[status.value])                            // 脚注
    const editable = computed(() => status.value === 'idle')                   // 只有空白页能改

    // 退出码要分三种：跑完 0 / 停掉 null / 还没跑 —
    const exitLabel = computed(() =>
        exitCode.value !== null ? String(exitCode.value)
            : status.value === 'stopped' ? 'null' : '—')

    // 页眉右上那串时间。空白页不显示 00:00，那会像"已经在跑"
    const clockText = computed(() => (status.value === 'idle' ? '--:--' : fmt(elapsed.value)))

    // 收工条上那颗按钮：出过一次就变成"翻到 05"
    const reportLabel = computed(() => (reportReady.value ? '翻到 05' : '出体检报告'))

    // ---------- 内部工具 ----------
    function fmt(s: number) {
        return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
    }

    function clockNow() {
        const d = new Date()
        return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
    }

    // 定时器只在这一个地方收，停止、重跑、卸载都走它 —— 免得漏清一个
    function stopTimers() {
        cancelScript?.(); cancelScript = null
        if (clock) { clearInterval(clock); clock = null }
        if (resetTimer) { clearTimeout(resetTimer); resetTimer = null }
    }

    // 清理入口。抽出来是为了两件事：
    //   1. 组件卸载挂它（onBeforeUnmount）
    //   2. 测试里能直接调，不必为了验证清理去挂一个组件
    function dispose() {
        stopTimers()
        offEvent()                              // 先退订，免得停进程时还收事件
        if (liveId.value) stopAgent(liveId.value)
        liveId.value = null
    }
    // ---------- 动作 ----------

    // 收工 Hook 缺失、版本不对或检测失败时，页面据此显示“去配置页安装”
    const hookSetupRequired = ref(false)

    // 启动前检测是异步的：防止连续点“开始”发出两次检测/启动
    let checkingStart = false

    async function start() {
        if (status.value === 'running' || checkingStart) return

        formError.value = null
        hookSetupRequired.value = false
        // 和体检页同一套：先校验，不合法就不进 running。
        // 前端只判"形状"：空值、像不像盘符、非法字符、长度。
        // 存在性不在这里判——浏览器没有 fs，那是桌面版主进程的事
        const taskCheck = checkWorkTask(draft.task)
        if (!taskCheck.ok) { formError.value = taskCheck.message; return }

        const pathCheck = checkProjectPath(draft.projectPath)
        if (!pathCheck.ok) { formError.value = pathCheck.message; return }

        const path = pathCheck.value
        const task = taskCheck.value

        // 桌面真实运行前，先确认项目里有当前环境可用的收工 Hook。
        // 网页版没有 Agent，也不写项目配置，继续走演示脚本。
        if (hasAgent()) {
            checkingStart = true
            try {
                const plan = await planHook(path)
                if (!plan.alreadyInstalled) {
                    formError.value = plan.willChange
                        ? '这个项目的收工 Hook 缺失或与当前环境不一致，请先到配置页安装或更新后再开始。'
                        : '这个项目还没有可用的收工 Hook，请先到配置页安装后再开始。'
                    hookSetupRequired.value = true
                    return
                }
            } catch (error) {
                const reason = error instanceof Error && error.message
                    ? error.message
                    : '无法检查收工 Hook'
                formError.value = `无法检查收工 Hook：${reason}`
                hookSetupRequired.value = true
                return
            } finally {
                checkingStart = false
            }
        }


        stopTimers()
        formError.value = null
        lines.value = []
        elapsed.value = 0
        exitCode.value = null
        reportReady.value = false
        stderrBuf = ''
        liveId.value = null
        startedAt.value = clockNow()
        status.value = 'running'

        clock = setInterval(() => { elapsed.value += 1 }, 1000)

        // 网页版没有桥：走演示脚本。必须放在 status='running' 之后：
        // 账目区只在非 idle 状态下渲染，早 return 的话行推了也看不见；
        // 同时 `status==='running'` 的幂等判断也会失效，连点几下会起多个脚本
        if (!hasAgent()) {
            cancelScript = playScript(
                buildScript({ sessionId: DEMO.sessionId, projectPath: path }),
                (line) => { lines.value.push(line) },
                finish,
            )
            return
        }


        const res = await startAgent({ projectPath: path, prompt: task })
        if (!res.ok) {
            // 起不来就当没跑过：时钟停掉，红字留在原地
            stopTimers()
            status.value = 'idle'
            formError.value = res.message
            return
        }
        sessionId.value = res.sessionId
        liveId.value = res.sessionId   // start 事件通常先到，这里只是兜底
    }

    function finish(code: number | null = 0) {
        stopTimers()
        exitCode.value = code
        liveId.value = null
        status.value = 'exited'     // 不在这里生成报告：05 要用户点一下才算数
    }


    function stop() {
        if (status.value !== 'running') return
        stopTimers()
        if (liveId.value) stopAgent(liveId.value)
        exitCode.value = null       // 停掉没有退出码，null 不是 0
        // 停止也记一行账：这一页写到最后发生了什么，不能只是"停了"
        lines.value.push({
            mark: '×',
            parts: [{ v: '已停止 · 进程树已收（退出码 ' }, { mono: true, v: 'null' }, { v: '）' }],
            note: '—',
            tone: 'need',
        })
        status.value = 'stopped'
        resetTimer = setTimeout(() => { if (status.value === 'stopped') toBlank() }, STOP_RESET_MS)
    }

    // 回到空白页：保留用户填的任务和路径，只清运行痕迹
    function toBlank() {
        stopTimers()
        lines.value = []
        elapsed.value = 0
        exitCode.value = null
        liveId.value = null
        stderrBuf = ''
        status.value = 'idle'
    }

    function again() {
        reportReady.value = false // 这一轮重来，上一份报告就不算"最新"了
        toBlank()
    }

    function openReport() {
        // 没跑完就想出报告＝编数据，直接挡住
        if (!reportReady.value) {
            if (status.value !== 'exited') return
            reportReady.value = true
        }
        // 记下从哪一页翻过来的，回退才有地方可回
        if (status.value !== 'report') workStatus.value = status.value
        status.value = 'report'
    }

    function back() {
        if (status.value !== 'report') return
        status.value = workStatus.value
    }

    // 只有"改成了非空路径"才撤红字。原来是无条件清空 ——
    // 用户把路径删空时，那句提示会被自己吃掉
    watch(() => draft.projectPath, (v) => {
        if (formError.value && checkProjectPath(v).ok) {
            formError.value = null
            hookSetupRequired.value = false
        }
    })

    // 订阅一次，整个组件生命周期都在听
    const offEvent = onAgentEvent((e: AgentEvent) => {

        if (e.type === 'start') {
            liveId.value = e.sessionId
            sessionId.value = e.sessionId
            return
        }

        // 没有 liveId，或不是这一轮的事件：直接丢
        if (!liveId.value || e.sessionId !== liveId.value) return

        if (e.type === 'stdout') {
            for (const line of adaptLine(e.line)) lines.value.push(line)
            return
        }
        if (e.type === 'stderr') { stderrBuf += e.data; return }
        if (e.type === 'error') { formError.value = e.message; finish(null); return }
        if (e.type === 'exit') {
            // 用户已经按了停止：状态是 stopped，别被 exit 改回 exited
            if (status.value !== 'running') { liveId.value = null; return }
            if (e.code !== 0 && stderrBuf.trim()) {
                lines.value.push({
                    mark: '!',
                    parts: [{ v: 'stderr：' }, { mono: true, v: stderrBuf.trim().slice(-160) }],
                    tone: 'need',
                })
            }
            finish(e.code)
        }
    })


    // 组件卸载（切走路由）必须停表，否则回来会看到两个会话在同时跑
    onBeforeUnmount(dispose)

    return {
        exitCode, draft, status, session, lines, elapsed, reportReady, formError,
        steps, folio, say, note, editable, exitLabel, clockText, reportLabel,
        start, stop, again, openReport, back, dispose, hookSetupRequired
    }
}
