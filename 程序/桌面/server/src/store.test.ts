import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createStore, isSafeRunId } from './store.ts'

const report = (
  runId: string,
  overrides: { source?: string; generatedAt?: string } = {},
) => ({
  runId,
  title: '测试',
  generatedAt: '2026-12-11T00:00:00.000Z',
  source: 'D:/tmp/project',
  summary: { total: 0, red: 0, yellow: 0, green: 0 },
  items: [],
  ...overrides,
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

test('latestFor 按项目返回最近一份，不混入其他项目', (t) => {
  const { root, store } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const projectA = path.join(root, 'app-a')
  const projectB = path.join(root, 'app-b')

  const older = report('run-20261201-000000-aaaaaa', {
    source: projectA,
    generatedAt: '2026-12-01T00:00:00.000Z',
  })
  const newer = report('run-20261210-000000-bbbbbb', {
    source: projectA,
    generatedAt: '2026-12-10T00:00:00.000Z',
  })
  const other = report('run-20261211-000000-cccccc', {
    source: projectB,
    generatedAt: '2026-12-11T00:00:00.000Z',
  })
  store.save(older)
  store.save(newer)
  store.save(other)

  // 同一项目有多份：按 generatedAt 取最新，不是按全局 runId
  assert.equal(store.latestFor(projectA)?.runId, newer.runId)
  // 路径末尾多一个分隔符仍算同一个项目
  assert.equal(store.latestFor(projectA + path.sep)?.runId, newer.runId)
  // 另一个项目只拿到自己的报告
  assert.equal(store.latestFor(projectB)?.runId, other.runId)
  // 没有记录的项目返回 null，不退回全局最新
  assert.equal(store.latestFor(path.join(root, 'app-c')), null)
})

test('latestFor 空路径返回 null', (t) => {
  const { root, store } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  store.save(report('run-20261211-000000-bbbbbb'))

  assert.equal(store.latestFor(''), null)
  assert.equal(store.latestFor('   '), null)
})

test('重启后 latestFor 能从磁盘找回对应项目的报告', (t) => {
  const { root, store } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const projectA = path.join(root, 'app-a')
  const older = report('run-20261201-000000-aaaaaa', {
    source: projectA,
    generatedAt: '2026-12-01T00:00:00.000Z',
  })
  const newer = report('run-20261210-000000-bbbbbb', {
    source: projectA,
    generatedAt: '2026-12-10T00:00:00.000Z',
  })
  store.save(older)
  store.save(newer)

  const reopened = createStore(root)
  assert.equal(reopened.latestFor(projectA)?.runId, newer.runId)
  assert.equal(reopened.latestFor(path.join(root, 'app-b')), null)
})

test('latestFor 扫描磁盘时跳过坏文件，仍能找到好报告', (t) => {
  const { root, store } = setup()
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const projectA = path.join(root, 'app-a')
  const good = report('run-20261210-000000-bbbbbb', { source: projectA })
  store.save(good)
  fs.writeFileSync(path.join(root, 'runs', 'run-bad.json'), '{oops')

  const reopened = createStore(root)
  assert.equal(reopened.latestFor(projectA)?.runId, good.runId)
})
