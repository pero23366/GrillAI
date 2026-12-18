import { build } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'


const HERE = path.dirname(fileURLToPath(import.meta.url))
const TOOLS_SOURCE = path.resolve(HERE, '../../工具')
const TOOLS_RUNTIME = path.resolve(HERE, '../resources/tools')

await build({
  entryPoints: ['src/index.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  outfile: '../resources/server/server.mjs',
  sourcemap: true,

  // 【为什么必须有这一段】
  // express 生态是 CJS，esbuild 把它们塞进 ESM 时会把 require 换成一个只会抛错的 shim：
  //   Error: Dynamic require of "tty" is not supported
  // 在模块顶部造一个真实的 require（createRequire），shim 就能正常解析 Node 内置模块。
  // 这是通用解法：以后再加任何 CJS 依赖（比如某个 SDK）都靠这一行，不用改别处。
  banner: {
    js: [
      "import { createRequire as __createRequire } from 'node:module';",
      "const require = __createRequire(import.meta.url);",
    ].join('\n'),
  },
})

/**
 * 运行时只带脚本和共享模块，不带测试、隐藏临时文件。
 * 例如 hook/.spike-xxx 不应该被打包。
 */
function includeRuntimeFile(source) {
  const relative = path.relative(TOOLS_SOURCE, source)
  if (!relative) return true

  const parts = relative.split(path.sep)
  return parts.every(
    (part) => !part.startsWith('.') && !part.endsWith('.test.mjs'),
  )
}
// 先清空旧副本，避免已删除或改名的旧文件继续留在运行时目录
fs.rmSync(TOOLS_RUNTIME, { recursive: true, force: true })
fs.cpSync(TOOLS_SOURCE, TOOLS_RUNTIME, {
  recursive: true,
  filter: includeRuntimeFile,
})
console.log(`已同步工具目录：${TOOLS_SOURCE} → ${TOOLS_RUNTIME}`)