import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SCRIPT = path.join(HERE, 'check.mjs')

const BOOK = [
  {
    id: 'alpha',
    strength: 'medium',
    verdict: {
      type: 'regex',
      scope: '*.js',
      spec: 'debugger',
      passOn: 'no-match',
    },
  },
  {
    id: 'beta',
    strength: 'strong',
    verdict: {
      type: 'regex',
      scope: '*.js',
      spec: 'eval\\(',
      passOn: 'no-match',
    },
  },
  {
    id: 'gamma',
    strength: 'weak',
    verdict: {
      type: 'regex',
      scope: '*.js',
      spec: 'http://',
      passOn: 'no-match',
    },
  },
]

function setup(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-check-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const project = path.join(root, 'project')
  const bookPath = path.join(root, 'tier1.json')

  fs.mkdirSync(project, { recursive: true })
  fs.writeFileSync(
    path.join(project, 'app.js'),
    "eval(userInput)\nconst api = 'http://example.com'\n",
    'utf8',
  )
  fs.writeFileSync(bookPath, JSON.stringify(BOOK), 'utf8')

  return { project, bookPath }
}

/** 运行真实脚本；额外参数原样传递，不经过 shell */
function run({ project, bookPath }, args = []) {
  const result = spawnSync(
    process.execPath,
    [
      SCRIPT,
      '--project',
      project,
      '--book',
      bookPath,
      '--json',
      ...args,
    ],
    { encoding: 'utf8', windowsHide: true },
  )

  assert.equal(result.error, undefined)
  assert.equal(result.signal, null)
  assert.ok(result.stdout.trim(), `脚本没有输出：${result.stderr}`)

  return {
    ...result,
    output: JSON.parse(result.stdout),
  }
}

test('--only 只检查指定判据，重复项去重并保持书中的顺序', (t) => {
  const fixture = setup(t)
  const result = run(fixture, [
    '--only',
    'gamma,alpha,gamma',
  ])

  assert.equal(result.status, 0)
  assert.deepEqual(
    result.output.results.map((item) => item.pageId),
    ['alpha', 'gamma'],
  )
  assert.deepEqual(result.output.summary, {
    total: 2,
    red: 1,
    yellow: 0,
    green: 1,
    block: true,
  })
})

test('--only= 明确表示空名单，不会退化成全量检查', (t) => {
  const fixture = setup(t)
  const result = run(fixture, ['--only='])

  assert.equal(result.status, 0)
  assert.deepEqual(result.output.results, [])
  assert.deepEqual(result.output.summary, {
    total: 0,
    red: 0,
    yellow: 0,
    green: 0,
    block: false,
  })
})

test('没有 --only 时保留独立命令行的全量检查行为', (t) => {
  const fixture = setup(t)
  const result = run(fixture)

  assert.equal(result.status, 0)
  assert.deepEqual(
    result.output.results.map((item) => item.pageId),
    ['alpha', 'beta', 'gamma'],
  )
  assert.equal(result.output.summary.total, 3)
})

test('--only 包含未知 id 时失败，并输出合法 JSON', (t) => {
  const fixture = setup(t)
  const result = run(fixture, ['--only', 'alpha,ghost'])

  assert.equal(result.status, 1)
  assert.match(result.output.error, /ghost/)
  assert.deepEqual(result.output.results, [])
  assert.equal(result.output.summary.block, false)
})

test('--only 缺少参数时失败，不会默认成全量', (t) => {
  const fixture = setup(t)
  const result = run(fixture, ['--only'])

  assert.equal(result.status, 1)
  assert.match(result.output.error, /--only 后必须提供判据 id/)
  assert.deepEqual(result.output.results, [])
  assert.equal(result.output.summary.total, 0)
})

test('JSON 模式参数放在 --only 前面时仍能正确解析', (t) => {
  const fixture = setup(t)
  const result = run(fixture, [
    '--json',
    '--only',
    'beta',
  ])

  assert.equal(result.status, 0)
  assert.deepEqual(
    result.output.results.map((item) => item.pageId),
    ['beta'],
  )
})