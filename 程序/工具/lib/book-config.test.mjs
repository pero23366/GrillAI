import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

import {
    defaultBookConfig,
    loadBookConfig,
    readBookConfigStrict,
    saveCriteria,
    saveHook,
    validateBookConfig,
} from './book-config.mjs'

// 模拟书源元数据：前两条只需内置 Node，后两条分别需要 npm / git
const CRITERIA = [
    { id: 'node-only', tools: [] },
    { id: 'node-explicit', tools: ['node'] },
    { id: 'need-npm', tools: ['npm'] },
    { id: 'need-git', tools: ['git'] },
]
const NODE_DEFAULTS = ['node-only', 'node-explicit']

//给配置读写相关的测试准备一个干净的临时沙盒目录，并在测试结束后自动清理。

function setup(t) {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'grill-book-config-'))
    t.after(() => fs.rmSync(root, { recursive: true, force: true }))
    return {
        root,
        file: path.join(root, 'book', 'settings.json'),
    }
}

test('首次没有文件时返回默认配置，且不创建文件', (t) => {
    const { root, file } = setup(t)
    const loaded = loadBookConfig({ dataDir: root, criteria: CRITERIA })

    assert.equal(loaded.source, 'default')
    assert.equal(loaded.warning, null)
    assert.equal(loaded.backupPath, null)
    assert.deepEqual(loaded.config, {
        version: 1,
        enabledCriterionIds: NODE_DEFAULTS,
        hookCriterionIds: NODE_DEFAULTS,
    })
    assert.equal(fs.existsSync(file), false)
})

test('保存判据不改写 Hook，重复项被去重并按书页顺序排列', (t) => {
    const { root, file } = setup(t)

    const saved = saveCriteria({
        dataDir: root,
        criteria: CRITERIA,
        enabledIds: ['need-git', 'node-only', 'need-git', 'node-explicit'],
    })

    assert.deepEqual(saved.enabledCriterionIds, [
        'node-only',
        'node-explicit',
        'need-git',
    ])
    assert.deepEqual(saved.hookCriterionIds, NODE_DEFAULTS)
    assert.ok(fs.existsSync(file))
})

test('保存 Hook 不改写判据，且允许包含已关闭的判据', (t) => {
    const { root } = setup(t)

    saveCriteria({
        dataDir: root,
        criteria: CRITERIA,
        enabledIds: ['node-only'],
    })

    const saved = saveHook({
        dataDir: root,
        criteria: CRITERIA,
        hookIds: ['node-only', 'need-npm', 'need-git'],
    })

    assert.deepEqual(saved.enabledCriterionIds, ['node-only'])
    assert.deepEqual(saved.hookCriterionIds, [
        'node-only',
        'need-npm',
        'need-git',
    ])
})

test('未知判据 id 被拒绝，且原文件内容不变', (t) => {
    const { root, file } = setup(t)

    saveCriteria({
        dataDir: root,
        criteria: CRITERIA,
        enabledIds: ['node-only'],
    })
    const before = fs.readFileSync(file, 'utf8')

    assert.throws(
        () =>
            saveHook({
                dataDir: root,
                criteria: CRITERIA,
                hookIds: ['missing-id'],
            }),
        /未知判据/,
    )
    assert.equal(fs.readFileSync(file, 'utf8'), before)
})

test('写入后重新读取从磁盘恢复，而不是回退默认值', (t) => {
    const { root } = setup(t)

    saveCriteria({
        dataDir: root,
        criteria: CRITERIA,
        enabledIds: ['need-npm'],
    })
    saveHook({
        dataDir: root,
        criteria: CRITERIA,
        hookIds: ['need-npm'],
    })

    const loaded = loadBookConfig({ dataDir: root, criteria: CRITERIA })
    assert.equal(loaded.source, 'file')
    assert.equal(loaded.warning, null)
    assert.deepEqual(loaded.config.enabledCriterionIds, ['need-npm'])
    assert.deepEqual(loaded.config.hookCriterionIds, ['need-npm'])
})

test('损坏 JSON 会改名备份并回退默认配置', (t) => {
    const { root, file } = setup(t)

    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, '{oops', 'utf8')

    const loaded = loadBookConfig({ dataDir: root, criteria: CRITERIA })

    assert.equal(loaded.source, 'default')
    assert.ok(loaded.warning)
    assert.ok(loaded.backupPath)
    assert.equal(fs.existsSync(file), false)
    assert.equal(fs.existsSync(loaded.backupPath), true)
    assert.equal(fs.readFileSync(loaded.backupPath, 'utf8'), '{oops')
    assert.deepEqual(loaded.config, {
        version: 1,
        enabledCriterionIds: NODE_DEFAULTS,
        hookCriterionIds: NODE_DEFAULTS,
    })
})

test('纯校验拒绝错误版本、非数组字段和未知 id', () => {
    const badVersion = validateBookConfig(
        {
            version: 2,
            enabledCriterionIds: [],
            hookCriterionIds: [],
        },
        CRITERIA,
    )
    assert.equal(badVersion.ok, false)

    const badField = validateBookConfig(
        {
            version: 1,
            enabledCriterionIds: 'node-only',
            hookCriterionIds: [],
        },
        CRITERIA,
    )
    assert.equal(badField.ok, false)

    const unknown = validateBookConfig(
        {
            version: 1,
            enabledCriterionIds: ['ghost'],
            hookCriterionIds: [],
        },
        CRITERIA,
    )
    assert.equal(unknown.ok, false)
    assert.match(unknown.errors.join(' '), /ghost/)
})

test('严格读取：配置文件不存在时返回 missing，且不创建目录或文件', (t) => {
    const { root, file } = setup(t)

    const read = readBookConfigStrict({
        dataDir: root,
        criteria: CRITERIA,
    })

    assert.deepEqual(read, { status: 'missing' })
    assert.equal(fs.existsSync(file), false)
})

test('严格读取：合法配置返回规范化后的两层名单', (t) => {
    const { root } = setup(t)

    saveCriteria({
        dataDir: root,
        criteria: CRITERIA,
        enabledIds: ['need-git', 'node-only', 'node-only'],
    })
    saveHook({
        dataDir: root,
        criteria: CRITERIA,
        hookIds: ['need-npm', 'need-git', 'need-npm'],
    })

    const read = readBookConfigStrict({
        dataDir: root,
        criteria: CRITERIA,
    })

    assert.deepEqual(read, {
        status: 'ok',
        config: {
            version: 1,
            enabledCriterionIds: ['node-only', 'need-git'],
            hookCriterionIds: ['need-npm', 'need-git'],
        },
    })
})

test('严格读取：坏 JSON 返回 invalid，不改名、不备份、不覆盖原文件', (t) => {
    const { root, file } = setup(t)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, '{oops', 'utf8')
    const entriesBefore = fs.readdirSync(path.dirname(file)).sort()

    const read = readBookConfigStrict({
        dataDir: root,
        criteria: CRITERIA,
    })

    assert.equal(read.status, 'invalid')
    assert.match(read.reason, /不是合法 JSON/)
    assert.equal(fs.existsSync(file), true)
    assert.equal(fs.readFileSync(file, 'utf8'), '{oops')
    assert.deepEqual(fs.readdirSync(path.dirname(file)).sort(), entriesBefore)
})

test('严格读取：错误版本、未知 id、字段类型错误均返回 invalid', (t) => {
    const cases = [
        {
            name: '错误版本',
            value: {
                version: 2,
                enabledCriterionIds: [],
                hookCriterionIds: [],
            },
            pattern: /version/,
        },
        {
            name: '未知 id',
            value: {
                version: 1,
                enabledCriterionIds: ['ghost'],
                hookCriterionIds: [],
            },
            pattern: /ghost/,
        },
        {
            name: '字段类型错误',
            value: {
                version: 1,
                enabledCriterionIds: 'node-only',
                hookCriterionIds: [],
            },
            pattern: /enabledCriterionIds/,
        },
    ]

    for (const item of cases) {
        const { root, file } = setup(t)
        fs.mkdirSync(path.dirname(file), { recursive: true })
        const raw = JSON.stringify(item.value)
        fs.writeFileSync(file, raw, 'utf8')

        const read = readBookConfigStrict({
            dataDir: root,
            criteria: CRITERIA,
        })

        assert.equal(read.status, 'invalid', item.name)
        assert.match(read.reason, item.pattern, item.name)
        // 严格读取不得修复、重写或备份配置
        assert.equal(fs.readFileSync(file, 'utf8'), raw)
        assert.deepEqual(fs.readdirSync(path.dirname(file)), ['settings.json'])
    }
})

test('严格读取：路径存在但无法作为文件读取时返回 unreadable', (t) => {
    const { root, file } = setup(t)
    // 把 settings.json 建成目录，读取时必然失败，但不是 ENOENT
    fs.mkdirSync(file, { recursive: true })

    const read = readBookConfigStrict({
        dataDir: root,
        criteria: CRITERIA,
    })

    assert.equal(read.status, 'unreadable')
    assert.ok(read.reason)
    assert.equal(fs.statSync(file).isDirectory(), true)
})
