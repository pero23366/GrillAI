import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
    saveCriteria,
    saveHook,
} from '../lib/book-config.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const HOOK = path.join(HERE, 'grill-stop.mjs')

// red-eval 与 green-debug 只依赖内置 Node，red-http 需要 npm
const BOOK = [
    {
        id: 'red-eval',
        tools: [],
        symptom: '使用了 eval',
        whyItMatters: 'eval 会执行不可信输入',
        challengeForAgent: '移除 eval',
        verdict: {
            type: 'regex',
            scope: '*.js',
            spec: 'eval\\(',
            passOn: 'no-match',
        },
    },
    {
        id: 'red-http',
        tools: ['npm'],
        symptom: '使用了明文 http',
        whyItMatters: '明文 http 可能泄露数据',
        challengeForAgent: '改用 https',
        verdict: {
            type: 'regex',
            scope: '*.js',
            spec: 'http://',
            passOn: 'no-match',
        },
    },
    {
        id: 'green-debug',
        tools: [],
        symptom: '残留 debugger',
        whyItMatters: '调试语句不应进入提交',
        challengeForAgent: '移除 debugger',
        verdict: {
            type: 'regex',
            scope: '*.js',
            spec: 'debugger',
            passOn: 'no-match',
        },
    },
]
const CRITERIA = BOOK.map((page) => ({ id: page.id, tools: page.tools }))

function setup(t) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-stop-hook-'))
    t.after(() => fs.rmSync(root, { recursive: true, force: true }))

    const dataDir = path.join(root, 'data')
    const projectPath = path.join(root, 'project')
    const bookPath = path.join(root, 'tier1.json')

    fs.mkdirSync(projectPath, { recursive: true })
    fs.writeFileSync(bookPath, JSON.stringify(BOOK), 'utf8')
    fs.writeFileSync(
        path.join(projectPath, 'app.js'),
        "eval(userInput)\nconst url = 'http://example.com'\n",
        'utf8',
    )

    return {
        root,
        dataDir,
        projectPath,
        bookPath,
        settingsFile: path.join(dataDir, 'book', 'settings.json'),
    }
}

function writeConfig(dataDir, enabledIds, hookIds) {
    saveCriteria({ dataDir, criteria: CRITERIA, enabledIds })
    saveHook({ dataDir, criteria: CRITERIA, hookIds })
}

/** 直接运行源码 Hook，显式传入临时 dataDir 与判据书 */
function runHook(fixture, overrides = {}) {
    const input = {
        cwd: fixture.projectPath,
        session_id: 'session-test',
        generation_id: 'generation-test',
        stop_hook_active: false,
        ...overrides,
    }

    const result = spawnSync(
        process.execPath,
        [
            HOOK,
            '--data-dir',
            fixture.dataDir,
            '--book',
            fixture.bookPath,
        ],
        {
            input: JSON.stringify(input),
            encoding: 'utf8',
            windowsHide: true,
            timeout: 15000,
        },
    )

    assert.equal(result.error, undefined)
    assert.equal(result.status, 0, `stderr: ${result.stderr}`)
    assert.equal(result.signal, null)

    const stdout = result.stdout.trim()
    return {
        stdout,
        stderr: result.stderr,
        output: stdout ? JSON.parse(stdout) : null,
        first: JSON.parse(
            fs.readFileSync(
                path.join(fixture.projectPath, '.grill', 'check-first.json'),
                'utf8',
            ),
        ),
    }
}
test('判据与 Hook 双开：只检查交集，并只按交集拦截', (t) => {
    const fixture = setup(t)
    writeConfig(
        fixture.dataDir,
        ['red-eval', 'red-http'],
        ['red-http'],
    )

    const result = runHook(fixture)

    assert.equal(result.output?.decision, 'block')
    assert.match(result.output.reason, /red-http/)
    assert.doesNotMatch(result.output.reason, /red-eval/)
    assert.deepEqual(
        result.first.results.map((item) => item.pageId),
        ['red-http'],
    )
    assert.equal(result.first.summary.total, 1)
})

test('判据开、Hook 关：收工不检查也不拦截', (t) => {
    const fixture = setup(t)
    writeConfig(fixture.dataDir, ['red-eval'], [])

    const result = runHook(fixture)

    assert.equal(result.output, null)
    assert.deepEqual(result.first.results, [])
    assert.equal(result.first.summary.total, 0)
    assert.equal(result.first.summary.block, false)
    assert.equal(result.first.error, undefined)
})

test('判据关、Hook 保留：收工不检查也不拦截', (t) => {
    const fixture = setup(t)
    writeConfig(fixture.dataDir, [], ['red-eval'])

    const result = runHook(fixture)

    assert.equal(result.output, null)
    assert.deepEqual(result.first.results, [])
    assert.equal(result.first.summary.block, false)
    assert.equal(result.first.error, undefined)

    // 判据关掉后 Hook 选择仍保留在配置中
    const onDisk = JSON.parse(
        fs.readFileSync(fixture.settingsFile, 'utf8'),
    )
    assert.deepEqual(onDisk.hookCriterionIds, ['red-eval'])
})

test('判据与 Hook 都关：收工不检查也不拦截', (t) => {
    const fixture = setup(t)
    writeConfig(fixture.dataDir, [], [])

    const result = runHook(fixture)

    assert.equal(result.output, null)
    assert.deepEqual(result.first.results, [])
    assert.equal(result.first.summary.total, 0)
    assert.equal(result.first.summary.block, false)
})
test('没有配置文件：按默认名单检查，默认启用的红项会被拦截', (t) => {
    const fixture = setup(t)

    const result = runHook(fixture)

    assert.equal(result.output?.decision, 'block')
    assert.match(result.output.reason, /red-eval/)
    assert.doesNotMatch(result.output.reason, /red-http/)
    assert.deepEqual(
        result.first.results.map((item) => item.pageId),
        ['red-eval', 'green-debug'],
    )
    assert.equal(result.first.summary.block, true)
})

test('配置损坏：放行、记录错误，且不改名或覆盖配置文件', (t) => {
    const fixture = setup(t)
    const dir = path.dirname(fixture.settingsFile)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(fixture.settingsFile, '{oops', 'utf8')
    const entriesBefore = fs.readdirSync(dir).sort()

    const result = runHook(fixture)

    assert.equal(result.output, null)
    assert.equal(result.first.summary.block, false)
    assert.deepEqual(result.first.results, [])
    assert.match(result.first.error, /配置不可用/)
    assert.match(result.first.error, /不是合法 JSON/)
    assert.equal(fs.readFileSync(fixture.settingsFile, 'utf8'), '{oops')
    assert.deepEqual(fs.readdirSync(dir).sort(), entriesBefore)
})

test('第二次收工回调：即使命中红项也只记录、不拦截', (t) => {
    const fixture = setup(t)
    writeConfig(fixture.dataDir, ['red-eval'], ['red-eval'])

    const result = runHook(fixture, { stop_hook_active: true })

    assert.equal(result.output, null)
    assert.equal(result.first.phase, 'final')
    assert.deepEqual(
        result.first.results.map((item) => item.pageId),
        ['red-eval'],
    )
    assert.equal(result.first.summary.block, true)
})