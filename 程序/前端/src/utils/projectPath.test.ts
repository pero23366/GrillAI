// utils/projectPath.test.ts
import { describe, expect, it } from 'vitest'
import { checkProjectPath } from './projectPath'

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
