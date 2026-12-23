import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { fetchLatestRelease } from '@/api/release'
import {
  DESKTOP_RELEASE,
  buildDownloadUrl,
  type ReleaseResolution,
} from '@/config/download'
import { useReleaseStore } from './release'

vi.mock('@/api/release', () => ({ fetchLatestRelease: vi.fn() }))

const mockedFetch = vi.mocked(fetchLatestRelease)
const CURRENT = DESKTOP_RELEASE.version
const NEXT: ReleaseResolution = {
  version: '1.4.0',
  url: 'https://pub-006d1d0b195a48f193b6a69b98d67d23.r2.dev/releases/GrillAI-Setup-1.4.0.exe',
  status: 'newer',
}
const FALLBACK: ReleaseResolution = {
  version: CURRENT,
  url: buildDownloadUrl(CURRENT),
  status: 'unavailable',
}

beforeEach(() => {
  setActivePinia(createPinia())
  mockedFetch.mockReset()
})

describe('useReleaseStore', () => {
  it('初始用构建时版本，未检查前不显示降级提示', () => {
    const store = useReleaseStore()

    expect(store.version).toBe(CURRENT)
    expect(store.url).toBe(buildDownloadUrl(CURRENT))
    expect(store.checked).toBe(false)
    expect(store.hasUpdate).toBe(false)
    expect(store.showFallbackNote).toBe(false)
  })

  it('检查成功后更新版本、地址与 hasUpdate', async () => {
    mockedFetch.mockResolvedValue(NEXT)
    const store = useReleaseStore()

    await store.ensureLoaded()

    expect(mockedFetch).toHaveBeenCalledWith(CURRENT)
    expect(store.version).toBe(NEXT.version)
    expect(store.url).toBe(NEXT.url)
    expect(store.hasUpdate).toBe(true)
    expect(store.checked).toBe(true)
    expect(store.loading).toBe(false)
    expect(store.showFallbackNote).toBe(false)
  })

  it('检查失败后显示降级提示', async () => {
    mockedFetch.mockResolvedValue(FALLBACK)
    const store = useReleaseStore()

    await store.ensureLoaded()

    expect(store.version).toBe(CURRENT)
    expect(store.showFallbackNote).toBe(true)
  })

  it('并发调用只触发一次请求', async () => {
    let resolveFn!: (value: ReleaseResolution) => void
    mockedFetch.mockImplementation(
      () =>
        new Promise<ReleaseResolution>((resolve) => {
          resolveFn = resolve
        }),
    )
    const store = useReleaseStore()

    const a = store.ensureLoaded()
    const b = store.ensureLoaded()
    expect(mockedFetch).toHaveBeenCalledTimes(1)
    expect(store.loading).toBe(true)

    resolveFn(NEXT)
    await Promise.all([a, b])
    expect(store.version).toBe(NEXT.version)
  })

  it('检查过后不重复请求，force 时才重查', async () => {
    mockedFetch.mockResolvedValue(NEXT)
    const store = useReleaseStore()

    await store.ensureLoaded()
    await store.ensureLoaded()
    expect(mockedFetch).toHaveBeenCalledTimes(1)

    await store.ensureLoaded(true)
    expect(mockedFetch).toHaveBeenCalledTimes(2)
  })

  it('请求意外 reject 时也落到降级状态', async () => {
    mockedFetch.mockRejectedValue(new Error('boom'))
    const store = useReleaseStore()

    await store.ensureLoaded()

    expect(store.checked).toBe(true)
    expect(store.loading).toBe(false)
    expect(store.version).toBe(CURRENT)
    expect(store.showFallbackNote).toBe(true)
  })
})
