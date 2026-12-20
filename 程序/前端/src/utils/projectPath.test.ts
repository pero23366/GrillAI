// utils/projectPath.test.ts
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readProject, writeProject, checkProjectPath } from './projectPath'

function makeStorage(): Storage {
  const data = new Map<string, string>()

  return {
    get length() {
      return data.size
    },
    clear() {
      data.clear()
    },
    getItem(key: string) {
      return data.get(key) ?? null
    },
    key(index: number) {
      return [...data.keys()][index] ?? null
    },
    removeItem(key: string) {
      data.delete(key)
    },
    setItem(key: string, value: string) {
      data.set(key, String(value))
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})
describe('当前项目路径', () => {
  it('写入后能读回，并使用 localStorage 的固定 key', () => {
    const storage = makeStorage()
    vi.stubGlobal('localStorage', storage)

    writeProject('D:\\code\\app')

    expect(readProject()).toBe('D:\\code\\app')
    expect(storage.getItem('grill.projectPath')).toBe('D:\\code\\app')
  })

  it('再次写入会覆盖上次项目，不影响其它 key', () => {
    const storage = makeStorage()
    vi.stubGlobal('localStorage', storage)
    storage.setItem('other', 'keep')

    writeProject('D:\\code\\a')
    writeProject('D:\\code\\b')

    expect(readProject()).toBe('D:\\code\\b')
    expect(storage.getItem('other')).toBe('keep')
  })

  it('没有记录时返回空字符串', () => {
    vi.stubGlobal('localStorage', makeStorage())

    expect(readProject()).toBe('')
  })

  it('传入空路径会删除记录', () => {
    const storage = makeStorage()
    vi.stubGlobal('localStorage', storage)

    writeProject('D:\\code\\app')
    writeProject('')

    expect(readProject()).toBe('')
    expect(storage.getItem('grill.projectPath')).toBeNull()
  })

  it('存储读取抛异常时返回空字符串，不向外抛', () => {
    vi.stubGlobal('localStorage', {
      getItem() {
        throw new Error('storage disabled')
      },
    })

    expect(() => readProject()).not.toThrow()
    expect(readProject()).toBe('')
  })

  it('存储写入抛异常时静默失败，不阻断页面操作', () => {
    vi.stubGlobal('localStorage', {
      setItem() {
        throw new Error('quota exceeded')
      },
      removeItem() {
        throw new Error('storage disabled')
      },
    })

    expect(() => writeProject('D:\\code\\app')).not.toThrow()
    expect(() => writeProject('')).not.toThrow()
  })
})
const ok = (s: string) => checkProjectPath(s).ok

describe('checkProjectPath', () => {
  it('空值与纯空格都不允许', () => {
    expect(ok('')).toBe(false)
    expect(ok('   ')).toBe(false)
  })

  it('必须是盘符开头的绝对路径', () => {
    expect(ok('D:\\code\\my-app')).toBe(true)
    expect(ok('D:/code/my-app')).toBe(true)
    expect(ok('code\\my-app')).toBe(false)
    expect(ok('\\\\server\\share')).toBe(false)   // UNC 暂不支持
  })

  it('只有盘符、连续分隔符、非法字符都拒绝', () => {
    expect(ok('D:\\')).toBe(false)
    expect(ok('D:\\\\code')).toBe(false)
    expect(ok('D:\\a*b')).toBe(false)
    expect(ok('D:\\a?b')).toBe(false)
  })

  it('中文、空格、结尾分隔符都允许', () => {
    expect(ok('D:\\我的 项目')).toBe(true)
    expect(ok('D:\\code\\my-app\\')).toBe(true)
  })

  it('返回 trim 后的值', () => {
    expect(checkProjectPath('  D:\\code  ')).toEqual({ ok: true, value: 'D:\\code' })
  })
})
