namespace Grill.Api.Models;

// 对应 check.mjs --json 输出的整个对象
public record ToolOutput
{
    public List<ToolItem> Results { get; init; } = new List<ToolItem>();
    public ToolSummary Summary { get; init; } = new ToolSummary();
    public string? Error { get; init; }   // 工具失败时会带这个字段
}

// 对应 results 里的一条
public record ToolItem
{
    public string PageId { get; init; } = "";
    public string Status { get; init; } = "";
    public bool Block { get; init; }
    public string Strength { get; init; } = "";
    public string Detail { get; init; } = "";
    public string Trust { get; init; } = "";
    public string Symptom { get; init; } = "";
    public string WhyItMatters { get; init; } = "";
    public string ManualCheck { get; init; } = "";
    public string ChallengeForHuman { get; init; } = "";
}

public record ToolSummary
{
    public int Total { get; init; }
    public int Red { get; init; }
    public int Yellow { get; init; }
    public int Green { get; init; }
    public bool Block { get; init; }
}
