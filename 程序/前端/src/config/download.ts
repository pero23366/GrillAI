const R2_URL = ''

const GITHUB_URL = 'https://github.com/pero23366/GrillAI/releases/download/v1.0.0/GrillAI-Setup-1.0.0.exe'

export const DOWNLOAD_URL = R2_URL || GITHUB_URL

export const DESKTOP_RELEASE = {
    version: '1.0.0',
    url: DOWNLOAD_URL,
    ready: Boolean(DOWNLOAD_URL),
}