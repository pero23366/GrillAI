#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, cpSync, readdirSync, statSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const desktop = path.join(root, '程序/桌面')
const front = path.join(root, '程序/前端')
const server = path.join(desktop, 'server')

const args = process.argv.slice(2)
const bump = args.includes('--bump') ? args[args.indexOf('--bump') + 1] : ''
const skipTests = args.includes('--skip-tests')
const testOnly = args.includes('--test-only')

function sh(cmd, cwd = root) {
  console.log(`\n$ ${cmd}`)
  const r = spawnSync(cmd, { cwd, stdio: 'inherit', shell: true })
  if (r.status !== 0) process.exit(r.status ?? 1)
}
function out(cmd, cwd = root) {
  return spawnSync(cmd, { cwd, encoding: 'utf8', shell: true }).stdout?.trim() ?? ''
}
function fail(msg) {
  console.error(`\n✗ ${msg}`)
  process.exit(1)
}
function walk(dir) {
  return existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])
    : []
}

if (bump) {
  if (!/^\d+\.\d+\.\d+$/.test(bump)) fail('--bump 需要 x.y.z，例如 1.1.2')
  sh(`npm version ${bump} --no-git-tag-version`, desktop)
}

const version = JSON.parse(
  readFileSync(path.join(desktop, 'package.json'), 'utf8'),
).version

console.log(`\n版本：${version}`)
if (out(`git tag -l "v${version}"`)) {
  console.warn(`⚠ tag v${version} 已存在。已发布过的版本不要重复出包。`)
}
if (out('git status --porcelain')) {
  console.warn('⚠ 工作区有未提交改动，发布前记得 commit。')
}

if (!skipTests) {
  const tests = ['src/store.test.ts', 'src/services/hookInstaller.test.ts']
  const pkg = JSON.parse(readFileSync(path.join(server, 'package.json'), 'utf8'))
  if (pkg.scripts?.test) {
    sh('npm test', server)
  } else if (tests.every((f) => existsSync(path.join(server, f)))) {
    sh(`node --experimental-strip-types --test ${tests.join(' ')}`, server)
  } else {
    console.warn('⚠ 后端测试文件缺失，跳过')
  }
  sh('npm test', front)
}

if (testOnly) process.exit(0)

sh('npm run build:server', desktop)
sh('npm run build', desktop)
sh('npm run build', front)

const webDest = path.join(desktop, 'resources/web')
rmSync(webDest, { recursive: true, force: true })
mkdirSync(path.dirname(webDest), { recursive: true })
cpSync(path.join(front, 'dist'), webDest, { recursive: true })
sh('npx electron-builder --win --x64', desktop)

const installer = path.join(desktop, 'release', `GrillAI-Setup-${version}.exe`)
const serverDir = path.join(desktop, 'release/win-unpacked/resources/server')

if (!existsSync(installer)) fail(`安装包不存在：${installer}`)
if (!existsSync(path.join(serverDir, 'server.mjs'))) fail('server.mjs 没有落在 resources/server/')
const bad = walk(serverDir).filter((f) => f.endsWith('.dll') || f.endsWith('Grill.Api.exe'))
if (bad.length) fail(`发现 .NET 残留：\n${bad.join('\n')}`)

const mb = (statSync(installer).size / 1024 / 1024).toFixed(1)
console.log(`\n✓ ${installer}（${mb} MB）`)
console.log('✓ resources/server/server.mjs 存在，未发现 .NET 残留')

const bucket = process.env.R2_BUCKET || 'grillai-dl'
const r2Base = process.env.R2_PUBLIC_BASE || 'https://pub-006d1d0b195a48f193b6a69b98d67d23.r2.dev'
const pages = process.env.PAGES_PROJECT || 'grillai'

// 夸克网盘备用链接：发布前用环境变量传入；不传则清单不含 alternatives
const quarkUrl = (process.env.QUARK_SHARE_URL || '').trim()
const quarkCode = (process.env.QUARK_CODE || '').trim()
if (quarkUrl) {
  let share
  try {
    share = new URL(quarkUrl)
  } catch {
    fail(`QUARK_SHARE_URL 不是合法地址：${quarkUrl}`)
  }
  if (
    share.protocol !== 'https:' ||
    share.hostname !== 'pan.quark.cn' ||
    !/^\/s\/[A-Za-z0-9_-]+\/?$/.test(share.pathname)
  ) {
    fail('QUARK_SHARE_URL 必须是 https://pan.quark.cn/s/<分享ID>')
  }
  if (quarkCode && !/^[A-Za-z0-9]{1,12}$/.test(quarkCode)) {
    fail('QUARK_CODE 需为 1–12 位字母数字')
  }
}

// 最新版本清单：出包时按 package.json 的 version 生成；运行时由前端读取
const manifestPath = path.join(desktop, 'release', 'latest.json')
const manifest = {
  version,
  url: `${r2Base}/releases/GrillAI-Setup-${version}.exe`,
  ...(quarkUrl
    ? {
        alternatives: [
          {
            type: 'netdisk',
            url: quarkUrl,
            ...(quarkCode ? { code: quarkCode } : {}),
          },
        ],
      }
    : {}),
}
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
console.log(`✓ 已生成 ${manifestPath}`)
if (!quarkUrl) console.warn('⚠ 未设置 QUARK_SHARE_URL，latest.json 不含网盘备用链接')

console.log(`
下一步：先手动运行解包版冒烟，通过后再执行：

  ./release/win-unpacked/GrillAI.exe

  git add -A
  git commit -m "release: v${version}"
  git tag "v${version}"
  git push origin HEAD
  git push origin "v${version}"

  gh release create "v${version}" "程序/桌面/release/GrillAI-Setup-${version}.exe" --title "v${version}" --notes "..."

  npx wrangler r2 object put "${bucket}/releases/GrillAI-Setup-${version}.exe" \\
    --file "程序/桌面/release/GrillAI-Setup-${version}.exe" \\
    --content-type application/octet-stream \\
    --cache-control "public, max-age=31536000, immutable" --remote

  curl -sI "${r2Base}/releases/GrillAI-Setup-${version}.exe" | head -6

  # 先确认安装包 200，再覆盖清单；顺序反了会指向不存在的文件
  npx wrangler r2 object put "${bucket}/releases/latest.json" \\
    --file "程序/桌面/release/latest.json" \\
    --content-type application/json \\
    --cache-control "public, max-age=60" --remote

  curl -s "${r2Base}/releases/latest.json"

  cd 程序/前端 && npm run build:demo
  npx wrangler pages deploy dist --project-name ${pages}
`)

