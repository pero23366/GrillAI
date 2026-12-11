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
  fs.mkdirSync(path.dirname(settings), { recursive: true })
  fs.writeFileSync(settings, ORIGINAL)
  const installer = createHookInstaller(
    'C:/Program Files/nodejs/node.exe',
    'C:/tools',
  )
  return { root, project, settings, installer }
}

function countOurHooks(file: string): number {
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
  const groups = parsed.hooks?.Stop ?? []
  return groups
    .flatMap((g: any) => g.hooks ?? [])
    .filter((c: any) => String(c.command).includes('grill-stop.mjs')).length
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
