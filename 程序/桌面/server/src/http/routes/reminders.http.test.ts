import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SERVER_ROOT = path.resolve(HERE, '../../..')
const BUNDLE = path.resolve(SERVER_ROOT, '../resources/server/server.mjs')

const BOOK = [
  {
    id: 'node-only',
    tools: [],
    strength: 'medium',
    verdict: {
      type: 'regex',
      scope: '*.js',
      spec: 'debugger',
      passOn: 'no-match',
    },
  },
]

function setup(t: TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-reminders-http-'))
  const dataDir = path.join(root, 'data')
  const bookPath = path.join(root, 'tier1.json')
  fs.writeFileSync(bookPath, JSON.stringify(BOOK), 'utf8')
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  return {
    root,
    dataDir,
    bookPath,
    remindersFile: path.join(dataDir, 'book', 'reminders.json'),
  }
}

async function startServer(
  t: TestContext,
  { dataDir, bookPath }: { dataDir: string; bookPath: string },
) {
  const child = spawn(
    process.execPath,
    [
      BUNDLE,
      '--port', '0',
      '--data-dir', dataDir,
      '--book', bookPath,
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  )

  let stdout = ''
  let stderr = ''
  let settled = false

  const port = await new Promise<number>((resolve, reject) => {
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      reject(new Error(`server 启动超时\nstdout: ${stdout}\nstderr: ${stderr}`))
    }, 5000)

    child.stdout.on('data', (chunk) => {
      stdout += String(chunk)
      const match = stdout.match(/GRILL_LISTENING (\d+)/)
      if (!match || settled) return
      settled = true
      clearTimeout(timer)
      resolve(Number(match[1]))
    })
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk)
    })
    child.on('error', (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(error)
    })
    child.on('exit', (code) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      reject(new Error(`server 提前退出 (${code})\nstderr: ${stderr}`))
    })
  })

  t.after(
    () =>
      new Promise<void>((resolve) => {
        if (child.exitCode !== null) return resolve()
        child.once('exit', () => resolve())
        child.kill()
      }),
  )

  return `http://127.0.0.1:${port}`
}

async function jsonOf(res: Awaited<ReturnType<typeof fetch>>) {
  return { status: res.status, body: await res.json() }
}

function reminder(overrides: Record<string, unknown> = {}) {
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

test('HTTP 提醒接口：默认空读、整表保存、读取和重启持久化', async (t) => {
  const { dataDir, bookPath, remindersFile } = setup(t)
  const base = await startServer(t, { dataDir, bookPath })

  const first = await jsonOf(await fetch(`${base}/api/book/reminders`))
  assert.equal(first.status, 200)
  assert.equal(first.body.code, 0)
  assert.equal(first.body.data.source, 'default')
  assert.equal(first.body.data.warning, null)
  assert.equal(first.body.data.backupPath, null)
  assert.deepEqual(first.body.data.config, {
    version: 1,
    reminders: [],
  })
  assert.equal(fs.existsSync(remindersFile), false)

  const saved = await jsonOf(
    await fetch(`${base}/api/book/reminders`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        reminders: [
          reminder({ title: '  先看 .env  ' }),
          reminder({
            id: 'r2',
            source: 'criterion',
            pageId: 'sec-plain-http',
            enabled: false,
          }),
        ],
      }),
    }),
  )
  assert.equal(saved.status, 200)
  assert.equal(saved.body.code, 0)
  assert.equal(saved.body.data.source, 'file')
  assert.equal(saved.body.data.config.reminders.length, 2)
  assert.equal(saved.body.data.config.reminders[0].title, '先看 .env')
  assert.equal(saved.body.data.config.reminders[1].pageId, 'sec-plain-http')
  assert.equal(saved.body.data.config.reminders[1].enabled, false)

  const again = await jsonOf(await fetch(`${base}/api/book/reminders`))
  assert.equal(again.status, 200)
  assert.deepEqual(again.body.data.config, saved.body.data.config)

  const onDisk = JSON.parse(fs.readFileSync(remindersFile, 'utf8'))
  assert.deepEqual(onDisk, saved.body.data.config)

  // 重启 server：不依赖内存缓存，提醒仍在
  const base2 = await startServer(t, { dataDir, bookPath })
  const reopened = await jsonOf(await fetch(`${base2}/api/book/reminders`))
  assert.equal(reopened.status, 200)
  assert.equal(reopened.body.data.source, 'file')
  assert.deepEqual(reopened.body.data.config, saved.body.data.config)
})

test('HTTP 提醒接口：非法输入返回 400，已有提醒文件不变', async (t) => {
  const { dataDir, bookPath, remindersFile } = setup(t)
  const base = await startServer(t, { dataDir, bookPath })

  const first = await jsonOf(
    await fetch(`${base}/api/book/reminders`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reminders: [reminder()] }),
    }),
  )
  assert.equal(first.status, 200)
  const before = fs.readFileSync(remindersFile, 'utf8')

  const duplicate = await jsonOf(
    await fetch(`${base}/api/book/reminders`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        reminders: [reminder({ id: 'same' }), reminder({ id: 'same' })],
      }),
    }),
  )
  assert.equal(duplicate.status, 400)
  assert.equal(duplicate.body.code, 1)
  assert.match(duplicate.body.message, /提醒 id 重复/)

  const missing = await jsonOf(
    await fetch(`${base}/api/book/reminders`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    }),
  )
  assert.equal(missing.status, 400)
  assert.equal(missing.body.code, 1)

  const notArray = await jsonOf(
    await fetch(`${base}/api/book/reminders`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reminders: 'oops' }),
    }),
  )
  assert.equal(notArray.status, 400)

  assert.equal(fs.readFileSync(remindersFile, 'utf8'), before)
  const again = await jsonOf(await fetch(`${base}/api/book/reminders`))
  assert.equal(again.body.data.config.reminders.length, 1)
})

test('HTTP 提醒接口：损坏文件返回 200 告警和备份，之后可重新保存', async (t) => {
  const { dataDir, bookPath, remindersFile } = setup(t)
  fs.mkdirSync(path.dirname(remindersFile), { recursive: true })
  fs.writeFileSync(remindersFile, '{oops', 'utf8')

  const base = await startServer(t, { dataDir, bookPath })

  const loaded = await jsonOf(await fetch(`${base}/api/book/reminders`))
  assert.equal(loaded.status, 200)
  assert.equal(loaded.body.code, 0)
  assert.equal(loaded.body.data.source, 'default')
  assert.deepEqual(loaded.body.data.config.reminders, [])
  assert.match(loaded.body.data.warning, /提醒文件损坏/)
  assert.ok(loaded.body.data.backupPath)
  assert.equal(
    fs.readFileSync(loaded.body.data.backupPath, 'utf8'),
    '{oops',
  )

  const saved = await jsonOf(
    await fetch(`${base}/api/book/reminders`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reminders: [reminder()] }),
    }),
  )
  assert.equal(saved.status, 200)
  assert.equal(saved.body.data.source, 'file')
  assert.equal(saved.body.data.warning, null)
  assert.equal(saved.body.data.config.reminders.length, 1)
})
