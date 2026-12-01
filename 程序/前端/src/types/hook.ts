// 后端 Models/HookDtos.cs 里两个 record 的镜像。
// 字段名不能改，ASP.NET 序列化出来就是这几个

export interface HookPlan {
  target: string           // 要写的文件完整路径
  before: string           // 现在的内容；文件不存在时是空串
  after: string            // 合并之后的内容
  willChange: boolean
  alreadyInstalled: boolean
}

export interface HookApplyResult {
  target: string
  changed: boolean         // 这次真的写盘了吗
  alreadyInstalled: boolean
  backedUp: boolean        // 有没有生成 .bak
  after: string
}
