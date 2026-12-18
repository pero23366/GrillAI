import { spawn } from 'node:child_process'
import path from 'node:path'

// 对应 C# 的 record ToolResult(int ExitCode, string StdOut, string StdErr)
export type ToolResult = {
  exitCode: number
  stdout: string
  stderr: string
}

// 对应 CheckRunner：C# 构造函数收 AppPaths，这里只收真正要用的两个值。
// 少一层依赖，测试时不用造假 config。
export function createRunner(nodeExe: string, toolsDir: string,bookPath: string,) {
  // 就是 _scriptPath = Path.Combine(paths.ToolsDir, "check.mjs")
  const scriptPath = path.join(toolsDir, 'check.mjs')
  /**
    * 执行体检。启用判据必须由调用方显式传入；
    * 空数组表示不检查任何判据，不会退化成全量。
    */
  function run(projectPath: string, enabledCriterionIds: readonly string[],): Promise<ToolResult> {
    return new Promise((resolve, reject) => {
      if (!Array.isArray(enabledCriterionIds)) {
        reject(new Error('体检必须传入启用判据数组'))
        return
      }

      const invalid = enabledCriterionIds.some(
        (id) =>
          typeof id !== 'string' ||
          id.trim() === '' ||
          id.trim() !== id ||
          id.includes(','),
      )
      if (invalid) {
        reject(new Error('启用判据名单包含非法 id'))
        return
      }

      // 使用 --only=... 单参数传递；空数组对应 --only=，脚本明确按零条处理
      const onlyArg = `--only=${enabledCriterionIds.join(',')}`

      // C# 是 ArgumentList.Add 三次；Node 直接给数组，引号由 spawn 处理
      const child = spawn(
        nodeExe,
        [scriptPath, '--project', projectPath, '--book', bookPath, onlyArg, '--json'],
        {
          windowsHide: true,   // 打包后无控制台，不设会闪黑框
        },
      )

      let stdout = ''
      let stderr = ''

      // 对应 StandardOutputEncoding = Encoding.UTF8
      child.stdout.setEncoding('utf8')
      child.stderr.setEncoding('utf8')

      // 两个流同时挂监听 = C# 那两个并发的 ReadToEndAsync
      child.stdout.on('data', (c: string) => { stdout += c })
      child.stderr.on('data', (c: string) => { stderr += c })

      // node 不存在时 spawn 不抛，只发 error；C# 那边是直接异常
      child.on('error', reject)

      // 用 close 不用 exit：close 才保证 stdio 全关完
      child.on('close', (code) => {
        resolve({ exitCode: code ?? -1, stdout, stderr })
      })
    })
  }

  return { run, scriptPath }
}

export type Runner = ReturnType<typeof createRunner>
