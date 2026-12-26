┌────────────── Electron 主进程（Node 环境） ──────────────┐
│ 管窗口、生命周期、IPC、读取项目文件、启动 Agent          │
│                                                         │
│  ① spawn 本地 HTTP server 子进程                         │
│  ② 创建 BrowserWindow，把后端地址通过参数交给 preload      │
└───────────────┬──────────────────────┬──────────────────┘
                │ HTTP                 │ IPC
                ▼                      ▼
     ② 本地 server 子进程         ③ preload 桥
     Express + 文件存储             白名单暴露少量能力
                ▲                      │
                │ HTTP                 ▼
                └──────────── ④ 渲染进程 Vue 页面
