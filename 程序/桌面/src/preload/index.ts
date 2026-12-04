import { contextBridge } from 'electron'

const PREFIX = '--api-base='
const arg = process.argv.find((a) => a.startsWith(PREFIX))
const base = arg ? arg.slice(PREFIX.length) : ''
//''适配开发环境

contextBridge.exposeInMainWorld('__API_BASE__', base)