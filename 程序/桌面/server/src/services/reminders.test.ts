import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
  ReminderInputError,
  createRemindersService,
  type Reminder,
} from './reminders.ts'

function setup(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-reminders-service-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const dataDir = path.join(root, 'data')
  const service = createRemindersService({ dataDir })

  return {
    root,
    dataDir,
    service,
    remindersFile: path.join(dataDir, 'book', 'reminders.json'),
    settingsFile: path.join(dataDir, 'book', 'settings.json'),
  }
}

function reminder(overrides: Partial<Reminder> = {}): Reminder {
  return {
    id: 'r1',
    title: '先看 .env 在不在 git 里',
    body: '新建项目第一次 commit 前跑一次 git ls-files .env。',
    enabled: true,
    source: 'manual',
    updatedAt: '2026-12-20',
    ...overrides,
  }
}

test('首次读取返回空列表，不创建提醒文件', (t: TestContext) => {
  const { service, remindersFile } = setup(t)

  const loaded = service.getReminders()

  assert.equal(loaded.source, 'default')
  assert.equal(loaded.warning, null)
  assert.equal(loaded.backupPath, null)
  assert.deepEqual(loaded.config, { version: 1, reminders: [] })
  assert.equal(fs.existsSync(remindersFile), false)
})

test('保存提醒后重新创建服务仍能读回', (t: TestContext) => {
  const { dataDir, service } = setup(t)

  const saved = service.saveReminders([
    reminder(),
    reminder({
      id: 'r2',
      source: 'criterion',
      pageId: 'sec-plain-http',
      enabled: false,
    }),
  ])

  assert.equal(saved.reminders.length, 2)

  const reopened = createRemindersService({ dataDir }).getReminders()

  assert.equal(reopened.source, 'file')
  assert.equal(reopened.warning, null)
  assert.deepEqual(reopened.config, saved)
  assert.equal(reopened.config.reminders[1].pageId, 'sec-plain-http')
  assert.equal(reopened.config.reminders[1].enabled, false)
})

test('保存空列表会清空已有提醒', (t: TestContext) => {
  const { service } = setup(t)
  service.saveReminders([reminder()])

  const saved = service.saveReminders([])

  assert.deepEqual(saved.reminders, [])
  assert.deepEqual(service.getReminders().config.reminders, [])
})

test('非法输入抛 ReminderInputError，原文件保持不变', (t: TestContext) => {
  const { service, remindersFile } = setup(t)
  service.saveReminders([reminder()])
  const before = fs.readFileSync(remindersFile, 'utf8')

  assert.throws(
    () =>
      service.saveReminders([
        reminder({ id: 'same' }),
        reminder({ id: 'same' }),
      ]),
    ReminderInputError,
  )

  assert.throws(
    () =>
      service.saveReminders([
        reminder({ source: 'criterion', pageId: '' }),
      ]),
    ReminderInputError,
  )

  assert.throws(
    () => service.saveReminders('not-an-array'),
    ReminderInputError,
  )

  assert.equal(fs.readFileSync(remindersFile, 'utf8'), before)
})

test('提醒文件损坏时回退空列表并备份，不触碰判据配置', (t: TestContext) => {
  const { service, remindersFile, settingsFile } = setup(t)
  fs.mkdirSync(path.dirname(remindersFile), { recursive: true })
  fs.writeFileSync(settingsFile, '{"version":1}', 'utf8')
  fs.writeFileSync(remindersFile, '{oops', 'utf8')

  const loaded = service.getReminders()

  assert.equal(loaded.source, 'default')
  assert.deepEqual(loaded.config.reminders, [])
  assert.ok(loaded.warning)
  assert.ok(loaded.backupPath)
  assert.equal(fs.readFileSync(loaded.backupPath, 'utf8'), '{oops')
  assert.equal(fs.readFileSync(settingsFile, 'utf8'), '{"version":1}')
})

test('写盘失败抛普通错误，不伪装成输入错误', (t: TestContext) => {
  const { root } = setup(t)
  const blockedDataDir = path.join(root, 'blocked')

  fs.mkdirSync(blockedDataDir, { recursive: true })
  // 把 book 建成普通文件，创建 book 目录时必然失败
  fs.writeFileSync(path.join(blockedDataDir, 'book'), 'occupied', 'utf8')

  const service = createRemindersService({ dataDir: blockedDataDir })

  assert.throws(
    () => service.saveReminders([reminder()]),
    (error: unknown) => {
      assert.ok(error instanceof Error)
      assert.equal(error instanceof ReminderInputError, false)
      assert.match(error.message, /保存个性化提醒失败/)
      return true
    },
  )
})