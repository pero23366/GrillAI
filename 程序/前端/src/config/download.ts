const VERSION = __APP_VERSION__

const R2_BASE = 'https://pub-006d1d0b195a48f193b6a69b98d67d23.r2.dev/releases'

const R2_URL = `${R2_BASE}/GrillAI-Setup-${VERSION}.exe`

const GITHUB_URL =  `https://github.com/pero23366/GrillAI/releases/download/v${VERSION}/GrillAI-Setup-${VERSION}.exe`


export const DOWNLOAD_URL = R2_URL || GITHUB_URL

export const DESKTOP_RELEASE = {
    version: VERSION,
    url: DOWNLOAD_URL,
    ready: Boolean(DOWNLOAD_URL),
}

// ---------------- 最新版本清单（远端只读，R2） ----------------

export const RELEASE_MANIFEST_URL = `${R2_BASE}/latest.json`

export type ReleaseManifest = {
  version: string
  url: string
}

/**
 * 清单判定结果：
 * same           远端与当前一致
 * newer          远端更新（有新版）
 * older-manifest 清单比当前页面/应用还旧（发布顺序异常），沿用当前版本，不降级
 * unavailable    拉取或校验失败，沿用构建时版本，界面应提示「暂时查不到最新版本」
 */
export type ReleaseResolution = {
  version: string
  url: string
  status: 'same' | 'newer' | 'older-manifest' | 'unavailable'
}

const VERSION_SHAPE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

// 清单被改坏也不能把用户带去别的站：只信任安装包真正会放的两个位置
const ALLOWED_URL_PREFIXES: Record<string, string> = {
  'pub-006d1d0b195a48f193b6a69b98d67d23.r2.dev': '/releases/',
  'github.com': '/pero23366/GrillAI/releases/',
}

function isVersion(value: unknown): value is string {
  return typeof value === 'string' && VERSION_SHAPE.test(value)
}

/** 按 x.y.z 逐段数字比较：a>b 返回 1，a<b 返回 -1，相等 0，格式不合法 null */
export function compareVersions(a: string, b: string): number | null {
  if (!isVersion(a) || !isVersion(b)) return null
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1
  }
  return 0
}

export function buildDownloadUrl(version: string): string {
  return `${R2_BASE}/GrillAI-Setup-${version}.exe`
}

export function parseReleaseManifest(raw: unknown): ReleaseManifest | null {
  if (!raw || typeof raw !== 'object') return null
  const { version, url } = raw as Record<string, unknown>
  if (!isVersion(version) || typeof url !== 'string') return null

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:') return null
  const prefix = ALLOWED_URL_PREFIXES[parsed.hostname]
  if (!prefix || !parsed.pathname.startsWith(prefix)) return null

  return { version, url }
}

export function resolveRelease(currentVersion: string, raw: unknown): ReleaseResolution {
  const fallback: ReleaseResolution = {
    version: currentVersion,
    url: buildDownloadUrl(currentVersion),
    status: 'unavailable',
  }
  if (!isVersion(currentVersion)) return fallback

  const manifest = parseReleaseManifest(raw)
  if (!manifest) return fallback

  const cmp = compareVersions(manifest.version, currentVersion) as number
  if (cmp > 0) return { version: manifest.version, url: manifest.url, status: 'newer' }
  if (cmp === 0) return { version: manifest.version, url: manifest.url, status: 'same' }
  // 清单比当前还旧：多半是发布顺序错了，按当前版本显示，不退回旧版
  return { version: currentVersion, url: buildDownloadUrl(currentVersion), status: 'older-manifest' }
}
