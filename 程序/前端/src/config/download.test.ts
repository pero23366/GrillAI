import { describe, expect, it } from 'vitest'
import {
  RELEASE_MANIFEST_URL,
  buildDownloadUrl,
  compareVersions,
  parseReleaseManifest,
  resolveRelease,
} from './download'

const R2 = 'https://pub-006d1d0b195a48f193b6a69b98d67d23.r2.dev/releases'
const GH = 'https://github.com/pero23366/GrillAI/releases/download'

describe('compareVersions', () => {
  it('按数字逐段比较，不按字符串', () => {
    expect(compareVersions('1.3.0', '1.3.0')).toBe(0)
    expect(compareVersions('1.4.0', '1.3.0')).toBe(1)
    expect(compareVersions('1.3.0', '1.4.0')).toBe(-1)
    expect(compareVersions('1.10.0', '1.9.0')).toBe(1)
    expect(compareVersions('2.0.0', '1.9.9')).toBe(1)
    expect(compareVersions('1.3.1', '1.3.0')).toBe(1)
  })

  it('格式不对返回 null', () => {
    for (const bad of ['v1.3.0', '1.3', '1.3.0-beta', '01.3.0', '', '1.3.a']) {
      expect(compareVersions(bad, '1.3.0')).toBeNull()
    }
  })
})

describe('parseReleaseManifest', () => {
  it('接受 R2 与 GitHub 两个白名单地址', () => {
    expect(parseReleaseManifest({ version: '1.4.0', url: `${R2}/GrillAI-Setup-1.4.0.exe` })).toEqual({
      version: '1.4.0',
      url: `${R2}/GrillAI-Setup-1.4.0.exe`,
    })
    expect(
      parseReleaseManifest({ version: '1.4.0', url: `${GH}/v1.4.0/GrillAI-Setup-1.4.0.exe` }),
    ).not.toBeNull()
  })

  it('字段缺失或格式坏返回 null', () => {
    expect(parseReleaseManifest(null)).toBeNull()
    expect(parseReleaseManifest('text')).toBeNull()
    expect(parseReleaseManifest({})).toBeNull()
    expect(parseReleaseManifest({ version: 'v1.4.0', url: `${R2}/a.exe` })).toBeNull()
    expect(parseReleaseManifest({ version: '1.4.0', url: 123 })).toBeNull()
    expect(parseReleaseManifest({ version: '1.4.0', url: 'not a url' })).toBeNull()
  })

  it('拒绝非白名单地址或非 https', () => {
    expect(parseReleaseManifest({ version: '1.4.0', url: 'http://evil.example/a.exe' })).toBeNull()
    expect(parseReleaseManifest({ version: '1.4.0', url: 'https://evil.example/a.exe' })).toBeNull()
    expect(
      parseReleaseManifest({ version: '1.4.0', url: `https://pub-006d1d0b195a48f193b6a69b98d67d23.r2.dev/other/a.exe` }),
    ).toBeNull()
    expect(parseReleaseManifest({ version: '1.4.0', url: 'https://github.com/other/repo/a.exe' })).toBeNull()
  })
})

describe('resolveRelease', () => {
  const manifest = { version: '1.4.0', url: `${R2}/GrillAI-Setup-1.4.0.exe` }

  it('远端更新：用清单的版本和地址', () => {
    expect(resolveRelease('1.3.0', manifest)).toEqual({ ...manifest, status: 'newer' })
  })

  it('远端一致：status same', () => {
    expect(resolveRelease('1.4.0', manifest)).toEqual({ ...manifest, status: 'same' })
  })

  it('清单比当前旧：沿用当前版本，不降级', () => {
    expect(resolveRelease('1.5.0', manifest)).toEqual({
      version: '1.5.0',
      url: buildDownloadUrl('1.5.0'),
      status: 'older-manifest',
    })
  })

  it('清单坏或拉取失败：回退构建时版本，status unavailable', () => {
    for (const bad of [null, undefined, {}, { version: '1.4.0', url: 'https://evil.example/a.exe' }]) {
      expect(resolveRelease('1.3.0', bad)).toEqual({
        version: '1.3.0',
        url: buildDownloadUrl('1.3.0'),
        status: 'unavailable',
      })
    }
  })
})

describe('常量', () => {
  it('清单地址在 R2 releases 下', () => {
    expect(RELEASE_MANIFEST_URL).toBe(`${R2}/latest.json`)
  })
})
describe('备用下载链接 alternatives', () => {
  const base = { version: '1.4.0', url: `${R2}/GrillAI-Setup-1.4.0.exe` }
  const alt = { type: 'netdisk', url: 'https://pan.quark.cn/s/AbC123', code: 'ab12' }

  it('解析夸克分享链接与提取码', () => {
    expect(parseReleaseManifest({ ...base, alternatives: [alt] })).toEqual({
      ...base,
      alternatives: [alt],
    })
  })

  it('丢弃非法备用项但不影响主清单', () => {
    const parsed = parseReleaseManifest({
      ...base,
      alternatives: [
        null,
        'text',
        { type: 'other', url: 'https://pan.quark.cn/s/ok' },
        { type: 'netdisk', url: 'http://pan.quark.cn/s/ok' },
        { type: 'netdisk', url: 'https://pan.baidu.com/s/ok' },
        { type: 'netdisk', url: 'https://pan.quark.cn/notshare/ok' },
        { type: 'netdisk', url: 'https://pan.quark.cn/s/' },
      ],
    })
    expect(parsed).toEqual(base)
  })

  it('提取码不合法只去掉 code，保留链接', () => {
    expect(
      parseReleaseManifest({ ...base, alternatives: [{ ...alt, code: 'bad code!' }] }),
    ).toEqual({ ...base, alternatives: [{ type: 'netdisk', url: alt.url }] })
  })

  it('最多保留 3 条', () => {
    const many = Array.from({ length: 4 }, (_, i) => ({
      type: 'netdisk',
      url: `https://pan.quark.cn/s/L${i}`,
    }))
    const parsed = parseReleaseManifest({ ...base, alternatives: many })
    expect(parsed?.alternatives?.map((a) => a.url)).toEqual([
      'https://pan.quark.cn/s/L0',
      'https://pan.quark.cn/s/L1',
      'https://pan.quark.cn/s/L2',
    ])
  })

  it('远端更新或一致时带出备用链接；旧清单或失败时不带', () => {
    const raw = { ...base, alternatives: [alt] }
    expect(resolveRelease('1.3.0', raw)).toEqual({
      ...base,
      status: 'newer',
      alternatives: [alt],
    })
    expect(resolveRelease('1.4.0', raw)).toEqual({
      ...base,
      status: 'same',
      alternatives: [alt],
    })
    expect(resolveRelease('1.5.0', raw)).toEqual({
      version: '1.5.0',
      url: buildDownloadUrl('1.5.0'),
      status: 'older-manifest',
    })
    expect(resolveRelease('1.3.0', null)).toEqual({
      version: '1.3.0',
      url: buildDownloadUrl('1.3.0'),
      status: 'unavailable',
    })
  })
})
