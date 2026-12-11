import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createStore, isSafeRunId } from './store.ts'

const report = (runId: string) => ({
  runId,
  title: '测试',
  generatedAt: '2026-12-11T00:00:00.000Z',
  source: 'D:/tmp/project',
  summary: { total: 0, red: 0, yellow: 0, green: 0 },
  items: [],
})

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-store-'))
  return { root, store: createStore(root) }
}

test('runId 白名单挡住路径穿越', (t) => {
  const { root, store } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  assert.equal(isSafeRunId('run-20261211-120000-abcdef'), true)
  assert.equal(isSafeRunId('../secret'), false)
  assert.equal(isSafeRunId(''), false)

  // 故意把一份合法报告放在 runs 目录外；get 仍必须返回 null
  fs.writeFileSync(path.join(root, 'secret.json'), JSON.stringify(report('secret')))
  assert.equal(store.get('../secret'), null)
})

test('坏 JSON 返回 null，不抛异常', (t) => {
  const { root, store } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  fs.writeFileSync(path.join(root, 'runs', 'run-bad.json'), '{oops')
  assert.equal(store.get('run-bad'), null)
})

test('save/get/latest 正常，latest 取 runId 最大的那份', (t) => {
  const { root, store } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const older = report('run-20260101-000000-aaaaaa')
  const newer = report('run-20261211-000000-bbbbbb')
  store.save(older)
  store.save(newer)

  assert.deepEqual(store.get(older.runId), older)
  assert.equal(store.latest()?.runId, newer.runId)
  assert.ok(fs.existsSync(path.join(root, 'runs', `${newer.runId}.json`)))
})

test('重启后 latest 能从磁盘恢复', (t) => {
  const { root, store } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const older = report('run-20260101-000000-aaaaaa')
  const newer = report('run-20261211-000000-bbbbbb')
  store.save(older)
  store.save(newer)

  const reopened = createStore(root)
  assert.equal(reopened.latest()?.runId, newer.runId)
  assert.deepEqual(reopened.get(older.runId), older)
})
