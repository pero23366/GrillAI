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

// 保证测的是最新路由和入口代码
execFileSync(
    process.execPath,
    [path.join(SERVER_ROOT, 'esbuild.config.mjs')],
    { cwd: SERVER_ROOT, stdio: 'inherit' },
)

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
    {
        id: 'need-npm',
        tools: ['npm'],
        strength: 'strong',
        verdict: {
            type: 'regex',
            scope: '*.js',
            spec: 'eval\\(',
            passOn: 'no-match',
        },
    },
    {
        id: 'need-git',
        tools: ['git'],
        strength: 'weak',
        verdict: {
            type: 'regex',
            scope: '*.js',
            spec: 'http://',
            passOn: 'no-match',
        },
    },
]



function setup(t: TestContext) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-book-http-'))
    const dataDir = path.join(root, 'data')
    const bookPath = path.join(root, 'tier1.json')
    fs.writeFileSync(bookPath, JSON.stringify(BOOK), 'utf8')
    t.after(() => fs.rmSync(root, { recursive: true, force: true }))
    return { root, dataDir, bookPath }
}

type BookConfigPath = {
  dataDir: string
  bookPath: string
}


async function startServer(t: TestContext, { dataDir, bookPath }:BookConfigPath ) {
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

test('HTTP 配置接口：默认读取、分别保存、持久化和 400', async (t) => {
    const { dataDir, bookPath } = setup(t)
    const base = await startServer(t, { dataDir, bookPath })

    // 首次读取：返回默认配置
    const first = await jsonOf(await fetch(`${base}/api/book/config`))
    assert.equal(first.status, 200)
    assert.equal(first.body.code, 0)
    assert.equal(first.body.data.source, 'default')
    assert.equal(first.body.data.warning, null)
    assert.equal(first.body.data.backupPath, null)
    assert.deepEqual(first.body.data.config, {
        version: 1,
        enabledCriterionIds: ['node-only'],
        hookCriterionIds: ['node-only'],
    })

    // 保存判据：Hook 不变
    const criteria = await jsonOf(
        await fetch(`${base}/api/book/criteria`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabledCriterionIds: ['need-git'] }),
        }),
    )
    assert.equal(criteria.status, 200)
    assert.deepEqual(criteria.body.data.enabledCriterionIds, ['need-git'])
    assert.deepEqual(criteria.body.data.hookCriterionIds, ['node-only'])

    // 保存 Hook：判据不变，且允许放入未启用判据
    const hook = await jsonOf(
        await fetch(`${base}/api/book/hook`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                hookCriterionIds: ['need-npm', 'need-git'],
            }),
        }),
    )
    assert.equal(hook.status, 200)
    assert.deepEqual(hook.body.data.enabledCriterionIds, ['need-git'])
    assert.deepEqual(hook.body.data.hookCriterionIds, [
        'need-npm',
        'need-git',
    ])

     // 未知 id：400，磁盘保持上一次合法内容
  const settingsFile = path.join(dataDir, 'book', 'settings.json')
  const before = fs.readFileSync(settingsFile, 'utf8')
  const bad = await jsonOf(
    await fetch(`${base}/api/book/criteria`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ enabledCriterionIds: ['ghost'] }),
    }),
  )
  assert.equal(bad.status, 400)
  assert.equal(bad.body.code, 1)
  assert.match(bad.body.message, /ghost/)
  assert.equal(fs.readFileSync(settingsFile, 'utf8'), before)

  
  // 缺字段：400
  const missing = await jsonOf(
    await fetch(`${base}/api/book/hook`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    }),
  )

   assert.equal(missing.status, 400)
  assert.equal(missing.body.code, 1)

    // 再次读取：来自文件且与磁盘一致
  const again = await jsonOf(await fetch(`${base}/api/book/config`))
  assert.equal(again.status, 200)
  assert.equal(again.body.data.source, 'file')
  assert.deepEqual(again.body.data.config, {
    version: 1,
    enabledCriterionIds: ['need-git'],
    hookCriterionIds: ['need-npm', 'need-git'],
  })

  
  const onDisk = JSON.parse(fs.readFileSync(settingsFile, 'utf8'))
  assert.deepEqual(onDisk, again.body.data.config)
})

test('体检接口按最新启用判据执行，且不受 Hook 名单影响', async (t) => {
    const { root, dataDir, bookPath } = setup(t)

    const projectPath = path.join(root, 'project')
    fs.mkdirSync(projectPath, { recursive: true })
    fs.writeFileSync(
        path.join(projectPath, 'app.js'),
        "eval(userInput)\nconst url = 'http://example.com'\n",
        'utf8',
    )

    const base = await startServer(t, { dataDir, bookPath })

    async function runReport() {
        const created = await jsonOf(
            await fetch(`${base}/api/reports`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ projectPath }),
            }),
        )
        assert.equal(created.status, 200)
        assert.equal(created.body.code, 0)

        const report = await jsonOf(
            await fetch(`${base}/api/reports/${created.body.data.runId}`),
        )
        assert.equal(report.status, 200)
        assert.equal(report.body.code, 0)
        return report.body.data
    }

    // 首次没有配置文件：默认只开放无需额外工具的 node-only
    const first = await runReport()
    assert.deepEqual(
        first.items.map((item: { pageId: string }) => item.pageId),
        ['node-only'],
    )
    assert.equal(first.summary.total, 1)

    // 启用 need-npm，但 Hook 仍保留 node-only
    const criteria = await jsonOf(
        await fetch(`${base}/api/book/criteria`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabledCriterionIds: ['need-npm'] }),
        }),
    )
    assert.equal(criteria.status, 200)

    const hook = await jsonOf(
        await fetch(`${base}/api/book/hook`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ hookCriterionIds: ['node-only'] }),
        }),
    )
    assert.equal(hook.status, 200)

    // 手动体检只按判据启用集合：只有 need-npm，不因 Hook 而漏掉，也不带上 node-only
    const second = await runReport()
    assert.deepEqual(
        second.items.map((item: { pageId: string }) => item.pageId),
        ['need-npm'],
    )
    assert.equal(second.items[0].status, 'red')
    assert.equal(second.summary.total, 1)

    // 启用名单为空：体检必须返回零条，而不是退回全量
    const cleared = await jsonOf(
        await fetch(`${base}/api/book/criteria`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabledCriterionIds: [] }),
        }),
    )
    assert.equal(cleared.status, 200)

    const empty = await runReport()
    assert.deepEqual(empty.items, [])
    assert.equal(empty.summary.total, 0)

    // 再启用两条：下一次体检立即读取最新名单，并按书页顺序返回
    const reopened = await jsonOf(
        await fetch(`${base}/api/book/criteria`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                enabledCriterionIds: ['need-git', 'need-npm'],
            }),
        }),
    )
    assert.equal(reopened.status, 200)

    const third = await runReport()
    assert.deepEqual(
        third.items.map((item: { pageId: string }) => item.pageId),
        ['need-npm', 'need-git'],
    )
    assert.equal(third.summary.total, 2)
})
