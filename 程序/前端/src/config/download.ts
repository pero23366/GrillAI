const VERSION = __APP_VERSION__

const R2_BASE = 'https://pub-006d1d0b195a48f193b6a69b98d67d23.r2.dev/releases'

const R2_URL = `${R2_BASE}/GrillAI-Setup-${VERSION}.exe`

const GITHUB_URL = `https://github.com/pero23366/GrillAI/releases/download/v${VERSION}/GrillAI-Setup-${VERSION}.exe`


export const DOWNLOAD_URL = R2_URL || GITHUB_URL

export const DESKTOP_RELEASE = {
  version: VERSION,
  url: DOWNLOAD_URL,
  ready: Boolean(DOWNLOAD_URL),
}

// ---------------- 最新版本清单（远端只读，R2） ----------------

export const RELEASE_MANIFEST_URL = `${R2_BASE}/latest.json`

export type ReleaseAlternative = {
  type: 'netdisk'
  url: string
  /** 提取码；可无 */
  code?: string
}

export type ReleaseManifest = {
  version: string
  url: string
  /** 可选备用下载渠道；旧页面会忽略这个字段 */
  alternatives?: ReleaseAlternative[]
}

export type ReleaseResolution = {
  version: string
  url: string
  status: 'same' | 'newer' | 'older-manifest' | 'unavailable'
  /** 仅当清单成功读取且版本不低于当前版本时才带出 */
  alternatives?: ReleaseAlternative[]
}


const VERSION_SHAPE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

// 清单被改坏也不能把用户带去别的站：只信任安装包真正会放的两个位置
const ALLOWED_URL_PREFIXES: Record<string, string> = {
  'pub-006d1d0b195a48f193b6a69b98d67d23.r2.dev': '/releases/',
  'github.com': '/pero23366/GrillAI/releases/',
}

const MAX_ALTERNATIVES = 3

// 只认夸克网盘的分享页：https://pan.quark.cn/s/<id>
const NETDISK_SHARE_PATH: Record<string, RegExp> = {
  'pan.quark.cn': /^\/s\/[A-Za-z0-9_-]+\/?$/,
}
const NETDISK_CODE_SHAPE = /^[A-Za-z0-9]{1,12}$/

/**
 * 解析备用下载链接：
 * 单项坏不影响主清单；不合法的项直接丢弃；最多保留 3 条。
 * 提取码不合法时只去掉 code，链接本身仍保留。
 */
function parseAlternatives(raw: unknown): ReleaseAlternative[] {
  if (!Array.isArray(raw)) return []

  const out: ReleaseAlternative[] = []
  for (const item of raw) {
    if (out.length >= MAX_ALTERNATIVES) break
    if (!item || typeof item !== 'object') continue

    const { type, url, code } = item as Record<string, unknown>
    if (type !== 'netdisk' || typeof url !== 'string') continue

    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      continue
    }
    if (parsed.protocol !== 'https:') continue

    const pattern = NETDISK_SHARE_PATH[parsed.hostname]
    if (!pattern || !pattern.test(parsed.pathname)) continue

    const alt: ReleaseAlternative = { type: 'netdisk', url }
    const trimmed = typeof code === 'string' ? code.trim() : ''
    if (NETDISK_CODE_SHAPE.test(trimmed)) alt.code = trimmed
    out.push(alt)
  }
  return out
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
  const { version, url, alternatives: rawAlternatives } = raw as Record<string, unknown>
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

  const alternatives = parseAlternatives(rawAlternatives)
  return alternatives.length
    ? { version, url, alternatives }
    : { version, url }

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
  if (cmp >= 0) {
    const result: ReleaseResolution = {
      version: manifest.version,
      url: manifest.url,
      status: cmp > 0 ? 'newer' : 'same',
    }
    if (manifest.alternatives) result.alternatives = manifest.alternatives
    return result
  }

  // 清单比当前还旧：多半是发布顺序错了，按当前版本显示，不退回旧版
  return { version: currentVersion, url: buildDownloadUrl(currentVersion), status: 'older-manifest' }
}
