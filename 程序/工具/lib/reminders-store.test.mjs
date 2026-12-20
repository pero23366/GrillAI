import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
    REMINDERS_VERSION,
    loadReminders,
    saveReminders,
    validateReminders,
} from './reminders-store.mjs'

function setup(t) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-reminders-'))
    t.after(() => fs.rmSync(root, { recursive: true, force: true }))

    return {
        root,
        file: path.join(root, 'book', 'reminders.json'),
    }
}

function reminder(overrides = {}) {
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

test('没有提醒文件时返回空列表，不创建目录和文件', (t) => {
    const { root, file } = setup(t)

    const loaded = loadReminders({ dataDir: root })

    assert.equal(loaded.source, 'default')
    assert.equal(loaded.warning, null)
    assert.equal(loaded.backupPath, null)
    assert.deepEqual(loaded.config, {
        version: REMINDERS_VERSION,
        reminders: [],
    })
    assert.equal(fs.existsSync(file), false)
    assert.equal(fs.existsSync(path.dirname(file)), false)
})

test('保存后能读回，并规范化字段、忽略多余字段', (t) => {
    const { root, file } = setup(t)

    const saved = saveReminders({
        dataDir: root,
        reminders: [
            reminder({
                id: ' r1 ',
                title: '  先看 .env  ',
                body: '  自己跑一次 git ls-files .env  ',
                updatedAt: ' 2026-12-20 ',
                extra: '不该留下',
            }),
            reminder({
                id: 'r2',
                source: 'criterion',
                pageId: ' sec-plain-http ',
                enabled: false,
            }),
        ],
    })

    assert.deepEqual(saved.reminders, [
        {
            id: 'r1',
            title: '先看 .env',
            body: '自己跑一次 git ls-files .env',
            enabled: true,
            source: 'manual',
            updatedAt: '2026-12-20',
        },
        {
            id: 'r2',
            title: '先看 .env 在不在 git 里',
            body: '新建项目第一次 commit 前跑一次 git ls-files .env。',
            enabled: false,
            source: 'criterion',
            pageId: 'sec-plain-http',
            updatedAt: '2026-12-20',
        },
    ])

    const loaded = loadReminders({ dataDir: root })
    assert.equal(loaded.source, 'file')
    assert.equal(loaded.warning, null)
    assert.deepEqual(loaded.config, saved)

    const disk = JSON.parse(fs.readFileSync(file, 'utf8'))
    assert.deepEqual(disk, saved)
    assert.equal(fs.readdirSync(path.dirname(file)).join(','), 'reminders.json')
})

test('可以保存空列表', (t) => {
    const { root } = setup(t)

    const saved = saveReminders({ dataDir: root, reminders: [] })

    assert.deepEqual(saved, { version: REMINDERS_VERSION, reminders: [] })
    assert.deepEqual(loadReminders({ dataDir: root }).config.reminders, [])
})

test('非法数据不会写盘，也不会破坏已有提醒', (t) => {
    const { root, file } = setup(t)
    const saved = saveReminders({ dataDir: root, reminders: [reminder()] })
    const before = fs.readFileSync(file, 'utf8')

    assert.throws(
        () =>
            saveReminders({
                dataDir: root,
                reminders: [
                    reminder({ id: 'r1' }),
                    reminder({ id: 'r1' }),
                ],
            }),
        /提醒 id 重复/,
    )

    assert.throws(
        () =>
            saveReminders({
                dataDir: root,
                reminders: [
                    reminder({
                        source: 'criterion',
                        pageId: '',
                    }),
                ],
            }),
        /缺少 pageId/,
    )

    assert.equal(fs.readFileSync(file, 'utf8'), before)
    assert.deepEqual(loadReminders({ dataDir: root }).config, saved)
    assert.equal(fs.readdirSync(path.dirname(file)).join(','), 'reminders.json')
})

test('校验能指出结构、来源、长度和日期问题', () => {
    assert.deepEqual(validateReminders(null), {
        ok: false,
        errors: ['提醒数据必须是对象'],
    })

    assert.deepEqual(
        validateReminders({ version: 2, reminders: [] }).ok,
        false,
    )

    const bad = validateReminders({
        version: REMINDERS_VERSION,
        reminders: [
            reminder({
                title: 'a'.repeat(41),
                body: 'b'.repeat(141),
                enabled: 'yes',
                updatedAt: '2026/12/20',
            }),
            reminder({
                id: 'r2',
                source: 'other',
            }),
        ],
    })

    assert.equal(bad.ok, false)
    const text = bad.errors.join('\n')
    assert.match(text, /标题 不能超过 40 个字/)
    assert.match(text, /内容 不能超过 140 个字/)
    assert.match(text, /enabled 必须是布尔值/)
    assert.match(text, /updatedAt 必须是 YYYY-MM-DD/)
    assert.match(text, /source 必须是 manual 或 criterion/)
})

test('JSON 损坏时备份原文件并回退空列表', (t) => {
    const { root, file } = setup(t)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, '{oops', 'utf8')

    const loaded = loadReminders({ dataDir: root })

    assert.equal(loaded.source, 'default')
    assert.deepEqual(loaded.config.reminders, [])
    assert.ok(loaded.backupPath)
    assert.match(loaded.warning ?? '', /提醒文件损坏/)
    assert.equal(fs.existsSync(file), false)
    assert.equal(fs.readFileSync(loaded.backupPath, 'utf8'), '{oops')
})

test('结构非法时同样备份并回退，不删除损坏内容', (t) => {
    const { root, file } = setup(t)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const broken = JSON.stringify({
        version: REMINDERS_VERSION,
        reminders: [{ id: 'r1', title: '' }],
    })
    fs.writeFileSync(file, broken, 'utf8')

    const loaded = loadReminders({ dataDir: root })

    assert.equal(loaded.source, 'default')
    assert.equal(loaded.backupPath !== null, true)
    assert.match(loaded.warning ?? '', /回退为空列表/)
    assert.equal(fs.readFileSync(loaded.backupPath, 'utf8'), broken)
})

test('损坏备份后仍可重新保存正常提醒', (t) => {
    const { root, file } = setup(t)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, 'not json', 'utf8')

    loadReminders({ dataDir: root })
    const saved = saveReminders({ dataDir: root, reminders: [reminder()] })

    assert.equal(saved.reminders.length, 1)
    assert.deepEqual(loadReminders({ dataDir: root }).config, saved)
    assert.equal(fs.existsSync(file), true)
})
