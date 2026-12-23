import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchLatestRelease } from './release'
import { RELEASE_MANIFEST_URL, buildDownloadUrl } from '@/config/download'

const CURRENT = '1.3.0'
const MANIFEST = {
  version: '1.4.0',
  url: 'https://pub-006d1d0b195a48f193b6a69b98d67d23.r2.dev/releases/GrillAI-Setup-1.4.0.exe',
}
const FALLBACK = {
  version: CURRENT,
  url: buildDownloadUrl(CURRENT),
  status: 'unavailable',
}

const fetchMock = vi.fn<typeof fetch>()

function okResponse(body: unknown): Response {
  return { ok: true, json: async () => body } as unknown as Response
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('fetchLatestRelease', () => {
  it('成功后返回远端版本，并只发一次 GET', async () => {
    fetchMock.mockResolvedValue(okResponse(MANIFEST))

    await expect(fetchLatestRelease(CURRENT)).resolves.toEqual({ ...MANIFEST, status: 'newer' })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(RELEASE_MANIFEST_URL)
    expect(init).toMatchObject({
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    })
    expect(init?.signal).toBeInstanceOf(AbortSignal)
  })

  it('远端与当前一致时 status 为 same', async () => {
    const same = { version: CURRENT, url: buildDownloadUrl(CURRENT) }
    fetchMock.mockResolvedValue(okResponse(same))

    await expect(fetchLatestRelease(CURRENT)).resolves.toEqual({ ...same, status: 'same' })
  })

  it('非 2xx 按不可用降级', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: async () => ({}) } as unknown as Response)

    await expect(fetchLatestRelease(CURRENT)).resolves.toEqual(FALLBACK)
  })

  it('断网 reject 时降级，不抛异常', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(fetchLatestRelease(CURRENT)).resolves.toEqual(FALLBACK)
  })

  it('JSON 解析失败时降级', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => {
        throw new SyntaxError('bad json')
      },
    } as unknown as Response)

    await expect(fetchLatestRelease(CURRENT)).resolves.toEqual(FALLBACK)
  })

  it('清单字段或地址不合法时降级', async () => {
    fetchMock.mockResolvedValue(okResponse({ version: '1.4.0', url: 'https://evil.example/a.exe' }))

    await expect(fetchLatestRelease(CURRENT)).resolves.toEqual(FALLBACK)
  })

  it('3 秒超时后中止请求并降级', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))
        }),
    )

    const pending = fetchLatestRelease(CURRENT)
    await vi.advanceTimersByTimeAsync(3000)

    await expect(pending).resolves.toEqual(FALLBACK)
  })
})
