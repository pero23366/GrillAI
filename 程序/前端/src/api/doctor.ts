import { httpGet } from './request'
import type { DoctorResult } from '@/types/doctor'
import { INITIAL_TOOLS } from '@/mock/book/book'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === '1'

/**
 * 体检。projectPath 可选：不传就只查四样全局工具。
 * 网页演示（VITE_USE_MOCK=1）没有后端，用演示工具状态；
 * 桌面 / 正常开发必须走真实 /api/doctor，不能造假。
 */
export function fetchDoctor(projectPath?: string): Promise<DoctorResult> {
    if (USE_MOCK) return mockFetchDoctor(projectPath)
    return httpGet<DoctorResult>('/doctor', projectPath ? { projectPath } : undefined)
}

/** 网页演示：node / git 已装、npm 未装，和书页 mock 保持一致 */
async function mockFetchDoctor(projectPath?: string): Promise<DoctorResult> {
    return {
        deps: [
            { id: 'dotnet', label: '.NET', installed: false, version: '' },
            ...INITIAL_TOOLS.map((tool) => ({
                id: tool.id,
                label: tool.label,
                installed: tool.installed,
                version: tool.installed ? (tool.version ?? '') : '',
            })),
        ],
        agent: {
            cliInstalled: false,
            version: '',
            projectDirExists: false,
            projectPath: projectPath ?? '',
        },
        checkedAt: '2026-12-19T00:00:00.000Z',
    }
}
