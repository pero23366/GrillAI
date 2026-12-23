import {
  RELEASE_MANIFEST_URL,
  resolveRelease,
  type ReleaseResolution,
} from '@/config/download'

const TIMEOUT_MS = 3000

/**
 * 读取远端最新版本清单。
 * 断网、超时、非 2xx、JSON 坏、清单字段坏都返回 unavailable，
 * 不抛异常，避免把下载页卡在请求上。
 */
export async function fetchLatestRelease(currentVersion: string): Promise<ReleaseResolution> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    const response = await fetch(RELEASE_MANIFEST_URL, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!response.ok) return resolveRelease(currentVersion, null)

    const data: unknown = await response.json()
    return resolveRelease(currentVersion, data)
  } catch {
    return resolveRelease(currentVersion, null)
  } finally {
    clearTimeout(timer)
  }
}
