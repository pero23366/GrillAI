import fs from 'node:fs'
import path from 'node:path'

export type HookPlan = {
  target: string; before: string; after: string
  willChange: boolean; alreadyInstalled: boolean
  corrupt: boolean          // 原文件解析失败或结构异常，after 是整份新配置
  parseError: string | null // 给人看的原因
}
export type HookApplyResult = {
  target: string; changed: boolean
  alreadyInstalled: boolean; backedUp: boolean; after: string
}

// 对应 C# 的 JsonException：控制器靠它区分"文件坏了我没敢动"(400) 和"写盘失败"(500)
export class JsonError extends Error { }

// C# 有 JsonObject 强类型；这里用 any 换可读性，边界由 isObj/parseJson 收口
type JsonObj = Record<string, any>

const isObj = (v: unknown): v is JsonObj => !!v && typeof v === 'object' && !Array.isArray(v)

// 【BOM】C# 的 File.ReadAllText 会吃掉 BOM；fs 读 utf8 会留 \uFEFF，JSON.parse 直接抛
const readText = (file: string) => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')

function parseJson(text: string, where: string): JsonObj {
  let v: unknown
  try { v = JSON.parse(text) }
  catch (e) { throw new JsonError(`${where} 解析失败：${(e as Error).message}`) }
  // C# `as JsonObject ?? throw`：根不是对象就拒绝，绝不当空对象处理
  if (!isObj(v)) throw new JsonError(`${where} 根节点不是一个对象`)
  return v
}

const hasMarker = (cmd: unknown) =>
  typeof cmd === 'string' && cmd.toLowerCase().includes('grill-stop.mjs')

function stopsOf(root: JsonObj): any[] | null {
  const hooks = root.hooks
  if (!isObj(hooks)) return null
  return Array.isArray(hooks.Stop) ? hooks.Stop : null
}

// 收集所有属于我们的 hook 命令；别人的 hook 不算
function ourCommands(root: JsonObj): string[] {
  const commands: string[] = []
  for (const group of stopsOf(root) ?? []) {
    if (!Array.isArray(group?.hooks)) continue
    for (const item of group.hooks) {
      if (hasMarker(item?.command)) commands.push(item.command)
    }
  }
  return commands
}

// 只有恰好一条且参数完全一致，才算已经安装到当前版本
function hasExactOurHook(root: JsonObj, command: string): boolean {
  const commands = ourCommands(root)
  return commands.length === 1 && commands[0] === command
}


// 【倒着删】正着删会让后面的索引前移，跳过下一条
function removeOurHook(root: JsonObj): boolean {
  const stops = stopsOf(root)
  if (!stops) return false
  let removed = false
  for (let i = stops.length - 1; i >= 0; i--) {
    const cmds = stops[i]?.hooks
    if (!Array.isArray(cmds)) continue
    for (let j = cmds.length - 1; j >= 0; j--) {
      if (!hasMarker(cmds[j]?.command)) continue
      cmds.splice(j, 1)
      removed = true
    }
    if (cmds.length === 0) stops.splice(i, 1)   // 空组是垃圾
  }
  return removed
}

// 对应 WriteAtomic：先写 .tmp 再改名，同分区 rename 是原子的
function writeAtomic(target: string, content: string): void {
  const tmp = target + '.tmp'
  try {
    fs.writeFileSync(tmp, content, 'utf8')   // Node 默认不写 BOM
    fs.renameSync(tmp, target)               // 可覆盖，且原子
  } catch (e) {
    try { fs.rmSync(tmp, { force: true }) } catch { /* 删不掉算了，下次覆盖 */ }
    throw e
  }
}

// 对应 JsonNode.DeepEquals：对象比字段集合（不看顺序），数组比元素顺序
function deepEqual(a: any, b: any): boolean {
  if (a === b) return true
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length
      && a.every((x: any, i: number) => deepEqual(x, b[i]))
  }
  if (!isObj(a) || !isObj(b)) return false
  const ka = Object.keys(a)
  return ka.length === Object.keys(b).length && ka.every((k) => k in b && deepEqual(a[k], b[k]))
}

const targetOf = (projectPath: string) => path.join(projectPath, '.codebuddy', 'settings.json')

export function createHookInstaller(
  nodeExe: string,
  toolsDir: string,
  dataDir: string,
  bookPath: string,
) {
  const scriptPath = path.join(toolsDir, 'hook', 'grill-stop.mjs')
  const resolvedDataDir = path.resolve(dataDir)
  const resolvedBookPath = path.resolve(bookPath)

  const toCommandPath = (value: string) => value.replace(/\\/g, '/')
  const quote = (value: string) => `"${toCommandPath(value)}"`

  // 显式传目录与书源，Hook 不再靠 APPDATA 和工作目录猜路径
  const command = [
    quote(nodeExe),
    quote(scriptPath),
    '--data-dir',
    quote(resolvedDataDir),
    '--book',
    quote(resolvedBookPath),
  ].join(' ')

  function insertOurHook(root: JsonObj): void {
    // 三态分开处理：没有就建、是对象就用、是别的东西就拒绝（硬覆盖会吃掉用户写错的配置）
    if (root.hooks === undefined || root.hooks === null) root.hooks = {}
    if (!isObj(root.hooks)) throw new JsonError('hooks 不是一个对象')
    const hooks = root.hooks

    if (hooks.Stop === undefined || hooks.Stop === null) hooks.Stop = []
    if (!Array.isArray(hooks.Stop)) throw new JsonError('hooks.Stop 不是一个数组')

    // 层级照抄仓库里那份真的 settings.json：Stop → matcher 组 → hooks → {type, command}
    hooks.Stop.push({
      hooks: [{
        type: 'command',
        command,
      }],
    })
  }

  function plan(projectPath: string): HookPlan {
    const target = targetOf(projectPath)
    const before = fs.existsSync(target) ? readText(target) : ''

    // 空文件当"还不存在"；有内容但解析不了，不再直接抛错，
    // 而是返回一份可覆盖的方案，由调用方明确确认后再写。
    let root: JsonObj = {}
    let corrupt = false
    let parseError: string | null = null

    if (before.trim()) {
      try {
        root = parseJson(before, 'settings.json')
      } catch (e) {
        if (!(e instanceof JsonError)) throw e
        corrupt = true
        parseError = (e as Error).message
      }
    }

    if (!corrupt) {
      try {
        if (hasExactOurHook(root, command)) {
          return {
            target, before, after: before,
            willChange: false, alreadyInstalled: true,
            corrupt: false, parseError: null,
          }
        }


        // 旧版命令或重复安装：先删掉所有旧条目，再写入当前命令
        removeOurHook(root)
        insertOurHook(root)
      } catch (e) {
        if (!(e instanceof JsonError)) throw e
        // 合法 JSON 但 hooks / hooks.Stop 结构不对：同样走可覆盖流程
        corrupt = true
        parseError = (e as Error).message
        root = {}
      }
    }

    if (corrupt) {
      // 原配置无法安全合并：生成一份只含我们这条 Hook 的完整新配置
      root = {}
      insertOurHook(root)
    }

    return {
      target, before, after: JSON.stringify(root, null, 2),
      willChange: true, alreadyInstalled: false,
      corrupt, parseError,
    }
  }


function apply(projectPath: string,
  options: { overwrite?: boolean } = {},
): HookApplyResult {
  const p = plan(projectPath)          // 预演和真写共用一套逻辑，避免"说会变、其实没变"
  
  if (p.corrupt && !options.overwrite) {
      throw new JsonError(p.parseError ?? 'settings.json 无法解析')
    }
  
    if (!p.willChange) {
    return { target: p.target, changed: false, alreadyInstalled: p.alreadyInstalled, backedUp: false, after: p.before }
  }
  fs.mkdirSync(path.dirname(p.target), { recursive: true })   // .codebuddy 可能不存在
  let backedUp = false
  if (fs.existsSync(p.target)) {
    fs.copyFileSync(p.target, p.target + '.bak')   // 覆盖旧 bak：语义是"最近一次动手之前"
    backedUp = true
  }
  writeAtomic(p.target, p.after)
  return { target: p.target, changed: true, alreadyInstalled: false, backedUp, after: p.after }
}

function remove(projectPath: string): HookApplyResult {
  const target = targetOf(projectPath)
  if (!fs.existsSync(target)) {
    return { target, changed: false, alreadyInstalled: false, backedUp: false, after: '' }
  }
  const before = readText(target)
  const root = parseJson(before, 'settings.json')
  if (!removeOurHook(root)) {
    return { target, changed: false, alreadyInstalled: false, backedUp: false, after: before }
  }
  // 删空了就把容器一起收掉：留 {"hooks":{"Stop":[]}} 比没有更难解释
  if (isObj(root.hooks)) {
    if (Array.isArray(root.hooks.Stop) && root.hooks.Stop.length === 0) delete root.hooks.Stop
    if (Object.keys(root.hooks).length === 0) delete root.hooks
  }
  if (Object.keys(root).length === 0) {
    fs.rmSync(target)          // 整个文件空了 → 恢复到"从来没有这个文件"
    return { target, changed: true, alreadyInstalled: false, backedUp: false, after: '' }
  }
  const after = JSON.stringify(root, null, 2)

  // 【验收第 5 条的唯一解】删完语义与动手前相同 → 把 .bak 整份拷回。
  // 重新序列化永远还原不了用户原来的缩进和字段顺序，只有拷回能做到逐字节相同。
  const bak = target + '.bak'
  if (fs.existsSync(bak)) {
    try {
      if (deepEqual(root, parseJson(readText(bak), 'settings.json.bak'))) {
        fs.copyFileSync(bak, target)
        return { target, changed: true, alreadyInstalled: false, backedUp: false, after }
      }
    } catch { /* .bak 坏了，走普通写回 */ }
  }
  writeAtomic(target, after)
  return { target, changed: true, alreadyInstalled: false, backedUp: false, after }
}

return { plan, apply, remove }
}

export type HookInstaller = ReturnType<typeof createHookInstaller>
