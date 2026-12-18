import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHookInstaller, JsonError } from './hookInstaller.ts'

const ORIGINAL = `{
  "permissions": { "allow": [] },
  "custom": "keep me"
}
`

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-hook-'))
  const project = path.join(root, 'project')
  const settings = path.join(project, '.codebuddy', 'settings.json')
  const dataDir = path.join(root, 'data')
  const bookPath = path.join(root, 'book', 'tier1.json')
  fs.mkdirSync(path.dirname(settings), { recursive: true })
  fs.writeFileSync(settings, ORIGINAL)
  fs.mkdirSync(dataDir, { recursive: true })
  fs.mkdirSync(path.dirname(bookPath), { recursive: true })
  fs.writeFileSync(bookPath, '[]', 'utf8')

  const installer = createHookInstaller(
    'C:/Program Files/nodejs/node.exe',
    'C:/tools',
    dataDir,
    bookPath,
  )
  return { root, project, settings, installer, dataDir, bookPath }
}

function ourHookCommands(file: string): string[] {
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
  const groups = parsed.hooks?.Stop ?? []
  return groups
    .flatMap((g: any) => g.hooks ?? [])
    .filter((c: any) => String(c.command).includes('grill-stop.mjs'))
    .map((c: any) => String(c.command))
}

function countOurHooks(file: string): number {
  return ourHookCommands(file).length
}


test('apply 两次是幂等的，只写一条 hook', (t) => {
  const { root, project, settings, installer } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const first = installer.apply(project)
  assert.equal(first.changed, true)
  assert.equal(first.alreadyInstalled, false)
  assert.equal(countOurHooks(settings), 1)

  const second = installer.apply(project)
  assert.equal(second.changed, false)
  assert.equal(second.alreadyInstalled, true)
  assert.equal(countOurHooks(settings), 1)
})

test('remove 后与原文逐字节相同', (t) => {
  const { root, project, settings, installer } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  installer.apply(project)
  const result = installer.remove(project)

  assert.equal(result.changed, true)
  // 不要看 result.after，真正的文件内容才是验收对象
  assert.equal(fs.readFileSync(settings, 'utf8'), ORIGINAL)
})

test('坏 JSON 抛 JsonError，且不修改原文件', (t) => {
  const { root, project, settings, installer } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  fs.writeFileSync(settings, '{oops')
  assert.throws(() => installer.plan(project), JsonError)
  assert.equal(fs.readFileSync(settings, 'utf8'), '{oops')
})

test('安装命令携带配置目录与判据书路径', (t) => {
  const { root, project, settings, installer, dataDir, bookPath } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  installer.apply(project)

  const commands = ourHookCommands(settings)
  assert.equal(commands.length, 1)

  const command = commands[0]
  const slash = (p: string) => p.replace(/\\/g, '/')

  assert.match(command, /--data-dir/)
  assert.match(command, /--book/)
  assert.ok(command.includes(`"${slash(dataDir)}"`))
  assert.ok(command.includes(`"${slash(bookPath)}"`))
})

test('旧版无参数 Hook 会在再次安装时被替换，而不是被当成已安装', (t) => {
  const { root, project, settings, installer, dataDir, bookPath } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const oldConfig = {
    permissions: { allow: [] },
    custom: 'keep me',
    hooks: {
      Stop: [{
        hooks: [{
          type: 'command',
          command: '"C:/Program Files/nodejs/node.exe" "C:/tools/hook/grill-stop.mjs"',
        }],
      }],
    },
  }
  fs.writeFileSync(settings, JSON.stringify(oldConfig, null, 2), 'utf8')

  const result = installer.apply(project)

  assert.equal(result.changed, true)
  assert.equal(result.alreadyInstalled, false)
  assert.equal(result.backedUp, true)

  const commands = ourHookCommands(settings)
  assert.equal(commands.length, 1)
  assert.ok(commands[0].includes('--data-dir'))
  assert.ok(commands[0].includes('--book'))

  const parsed = JSON.parse(fs.readFileSync(settings, 'utf8'))
  assert.deepEqual(parsed.permissions, { allow: [] })
  assert.equal(parsed.custom, 'keep me')

  const slash = (p: string) => p.replace(/\\/g, '/')
  assert.ok(commands[0].includes(`"${slash(dataDir)}"`))
  assert.ok(commands[0].includes(`"${slash(bookPath)}"`))

  // 已经升级后，再安装应恢复幂等
  const second = installer.apply(project)
  assert.equal(second.changed, false)
  assert.equal(second.alreadyInstalled, true)
  assert.equal(countOurHooks(settings), 1)
})
