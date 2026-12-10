import { build } from 'esbuild'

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
