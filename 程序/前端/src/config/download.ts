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