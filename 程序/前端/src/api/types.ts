/**
 * 全局接口类型定义
 * 约定：后端统一返回 { code, message, data }，code === 0 表示成功
 */

export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

/** 分页返回结构，列表类接口复用 */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

/** 分页查询参数 */
export interface PageQuery {
  page?: number
  pageSize?: number
  keyword?: string
}
