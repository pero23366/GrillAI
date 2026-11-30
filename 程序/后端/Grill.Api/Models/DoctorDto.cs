namespace Grill.Api.Models;

/// 一项工具的状态。
/// installed=false 时 version 一定是空串 —— 前端靠这个区分「未安装」和「装了但读不到版本」
public class DepStatusDto
{
    public string Id { get; set; } = "";      // dotnet / node / git / npm，前端拿它对旧数据
    public string Label { get; set; } = "";   // 给人看的名字。放后端，前端不用再维护一份对照表
    public bool Installed { get; set; }
    public string Version { get; set; } = "";
}

/// Agent 这一层：CLI 在不在、项目里有没有 .codebuddy/
public class AgentStatusDto
{
    public bool CliInstalled { get; set; }
    public string Version { get; set; } = "";
    public bool ProjectDirExists { get; set; }
    public string ProjectPath { get; set; } = "";   // 回显前端传的路径，便于排查"看的是哪个项目"
}

/// 一次体检的完整结果
public class DoctorDto
{
    public List<DepStatusDto> Deps { get; set; } = new();
    public AgentStatusDto Agent { get; set; } = new();
    public string CheckedAt { get; set; } = "";     // ISO 时间，前端可以直接显示"刚刚检测"
}
