import { httpGet, httpPost } from './request'

export interface UserInfo {
  id: string
  email: string
  nickname: string
  avatar?: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  email: string
  password: string
  nickname: string
}

export interface LoginResult {
  token: string
  user: UserInfo
}

export function login(payload: LoginPayload) {
  return httpPost<LoginResult>('/auth/login', payload)
}

export function register(payload: RegisterPayload) {
  return httpPost<LoginResult>('/auth/register', payload)
}

export function fetchCurrentUser() {
  return httpGet<UserInfo>('/auth/me')
}
