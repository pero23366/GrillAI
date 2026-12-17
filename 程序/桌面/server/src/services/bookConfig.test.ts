import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  BookConfigInputError,
  createBookConfigService,
} from './bookConfig.ts'

const BOOK = [
  { id: 'node-only', tools: [] },
  { id: 'node-explicit', tools: ['node'] },
  { id: 'need-npm', tools: ['npm'] },
  { id: 'need-git', tools: ['git'] },
]
const NODE_DEFAULTS = ['node-only', 'node-explicit']

function setup(t:TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-book-service-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  const dataDir = path.join(root, 'data')
  const bookPath = path.join(root, 'tier1.json')
  fs.writeFileSync(bookPath, JSON.stringify(BOOK), 'utf8')
  const service = createBookConfigService({ dataDir, bookPath })
  return {
    root,
    dataDir,
    bookPath,
    service,
    settingsFile: path.join(dataDir, 'book', 'settings.json'),
  }
}

test('首次读取返回默认配置，不创建配置文件', (t:TestContext) => {
  const { service, settingsFile } = setup(t)
  const loaded = service.getConfig()

  assert.equal(loaded.source, 'default')
  assert.equal(loaded.warning, null)
  assert.deepEqual(loaded.config, {
    version: 1,
    enabledCriterionIds: NODE_DEFAULTS,
    hookCriterionIds: NODE_DEFAULTS,
  })
  assert.equal(fs.existsSync(settingsFile), false)
})

test('保存判据只改启用集合，Hook 保持原值', (t:TestContext) => {
  const { service } = setup(t)

  const saved = service.saveCriteria(['need-git', 'node-only', 'node-only'])
  assert.deepEqual(saved.enabledCriterionIds, ['node-only', 'need-git'])
  assert.deepEqual(saved.hookCriterionIds, NODE_DEFAULTS)
})

test('保存 Hook 只改 Hook 集合，允许保留已关闭判据', (t:TestContext) => {
  const { service } = setup(t)
  service.saveCriteria(['node-only'])

  const saved = service.saveHook(['node-only', 'need-npm', 'need-git'])
  assert.deepEqual(saved.enabledCriterionIds, ['node-only'])
  assert.deepEqual(saved.hookCriterionIds, [
    'node-only',
    'need-npm',
    'need-git',
  ])
})

test('未知 id 和非数组输入抛输入错误，原文件不变', (t:TestContext )=> {
  const { service, settingsFile } = setup(t)
  service.saveCriteria(['node-only'])
  const before = fs.readFileSync(settingsFile, 'utf8')

  assert.throws(
    () => service.saveCriteria(['ghost']),
    BookConfigInputError,
  )
  assert.throws(
    () => service.saveHook('need-npm'),
    BookConfigInputError,
  )
  assert.equal(fs.readFileSync(settingsFile, 'utf8'), before)
})

test('重新创建服务后能从磁盘恢复两层配置', (t:TestContext) => {
  const { dataDir, bookPath, service } = setup(t)
  service.saveCriteria(['need-git'])
  service.saveHook(['need-npm', 'need-git'])

  const reopened = createBookConfigService({ dataDir, bookPath })
  const loaded = reopened.getConfig()

  assert.equal(loaded.source, 'file')
  assert.equal(loaded.warning, null)
  assert.deepEqual(loaded.config.enabledCriterionIds, ['need-git'])
  assert.deepEqual(loaded.config.hookCriterionIds, ['need-npm', 'need-git'])
})

test('配置文件损坏时回退默认值并留下备份', (t:TestContext) => {
  const { service, settingsFile } = setup(t)
  fs.mkdirSync(path.dirname(settingsFile), { recursive: true })
  fs.writeFileSync(settingsFile, '{oops', 'utf8')

  const loaded = service.getConfig()

  assert.equal(loaded.source, 'default')
  assert.ok(loaded.warning)
  assert.ok(loaded.backupPath)
  assert.equal(fs.existsSync(loaded.backupPath), true)
  assert.equal(fs.readFileSync(loaded.backupPath, 'utf8'), '{oops')
  assert.deepEqual(loaded.config.enabledCriterionIds, NODE_DEFAULTS)
})

test('写盘失败抛普通错误，不伪装成输入错误', (t:TestContext) => {
  const { root, bookPath } = setup(t)
  const dataDir = path.join(root, 'blocked')
  fs.mkdirSync(dataDir, { recursive: true })
  // 把 book 建成普通文件，mkdir book 目录时必然失败
  fs.writeFileSync(path.join(dataDir, 'book'), 'occupied', 'utf8')

  const service = createBookConfigService({ dataDir, bookPath })
  assert.throws(
    () => service.saveCriteria(['node-only']),
    (error) => {
      assert.ok(error instanceof Error)
      assert.equal(error instanceof BookConfigInputError, false)
      assert.match(error.message, /保存质疑之书配置失败/)
      return true
    },
  )
})

test('判据书结构异常时创建服务直接失败', (t:TestContext) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-book-bad-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const bookPath = path.join(root, 'tier1.json')
  fs.writeFileSync(
    bookPath,
    JSON.stringify([
      { id: 'same', tools: [] },
      { id: 'same', tools: [] },
    ]),
    'utf8',
  )

  assert.throws(
    () =>
      createBookConfigService({
        dataDir: path.join(root, 'data'),
        bookPath,
      }),
    /重复 id/,
  )
})