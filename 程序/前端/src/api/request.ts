import axios from "axios";
import { API_BASE } from './base'

export interface ApiEnvelope<T> {
  code: number
  message: string
  data: T
}

const http = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
})

//前端拦截器只为了文本，不要代码噪声
http.interceptors.response.use(
    (res) => {
        const body = res.data as ApiEnvelope<unknown>
        if(body&&typeof body ==='object'&&typeof body.code === 'number')
            //防三种情况：后端返回了空、返回了字符串（比如错误页 HTML）、返回了别的 JSON 但没有 code 字段
        {
            if(body.code !== 0)return Promise.reject(new Error(body.message||'请求丢失'))
                //把"业务失败"转成"异常"
                res.data=body.data
                //把外层扒掉。替换掉之后，页面拿到的 res.data 就是业务数据本身
        }
        return res
    },
    
    //四级兜底
    (err) => Promise.reject(new Error(
  err?.response?.data?.message ||// ① 后端自己给的话
  (err?.code === 'ECONNABORTED' ? '请求超时' : '') || // ② 超时就骂超时
  err?.message || // ③ axios 的英文原话
  '网络异常'// ④ 实在没东西了
))

)

//封装接口
export const httpGet = <T>(url:string,params?: Record<string,unknown>)=>
    http.get<T>(url, {params}).then((r)=>r.data)

export const httpPost=<T>(url:string,body?:unknown)=>
    http.post<T>(url,body).then((r)=>r.data)

export const httpPut = <T>(url: string, body?: unknown) =>
    http.put<T>(url, body).then((r) => r.data)
