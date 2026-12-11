const R2_URL = ''

const VERSION = __APP_VERSION__

const GITHUB_URL =  `https://github.com/pero23366/GrillAI/releases/download/v${VERSION}/GrillAI-Setup-${VERSION}.exe`


export const DOWNLOAD_URL = R2_URL || GITHUB_URL

export const DESKTOP_RELEASE = {
    version: VERSION,
    url: DOWNLOAD_URL,
    ready: Boolean(DOWNLOAD_URL),
}