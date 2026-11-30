// 后端 /api/doctor 的返回形状。字段和 Models/DoctorDto.cs 一一对应
// （ASP.NET 默认把 PascalCase 转成 camelCase，所以这里全是小写开头）

export interface DepStatus {
  id: string          // dotnet / node / git / npm
  label: string       // 显示名，后端给
  installed: boolean
  version: string     // 没装时是空串
}

export interface AgentStatus {
  cliInstalled: boolean
  version: string
  projectDirExists: boolean   // <项目>/.codebuddy 在不在
  projectPath: string         // 回显，排查"看的是哪个项目"
}

export interface DoctorResult {
  deps: DepStatus[]
  agent: AgentStatus
  checkedAt: string
}
