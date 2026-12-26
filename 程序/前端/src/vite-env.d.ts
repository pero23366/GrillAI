
/// <reference types="vite/client" />

declare const __APP_VERSION__: string

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string
  readonly VITE_PROXY_TARGET?: string
  readonly VITE_USE_MOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

interface Window {
  /** 桌面版才有：复制安装命令并打开 PowerShell；网页版是 undefined */
  __DESKTOP_INSTALL__?: {
    openTerminal: (id: 'git' | 'npm' | 'codebuddy'| 'codebuddy-auth') => Promise<{ ok: boolean; message?: string }>
  }
  /** 桌面版才有：打开系统选文件夹对话框，取消或失败返回 null */
  __DESKTOP_FOLDER__?: {
    pick: (defaultPath?: string) => Promise<string | null>
  }
}
