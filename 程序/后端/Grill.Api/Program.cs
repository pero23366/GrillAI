var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var items = new List<ItemDto>
{
    new ItemDto
    {
     PageId = "sec-hardcoded-key",
        Status = "red",
        Strength = "strong",
        Symptom = "密钥可能直接写在代码里了",
        WhyItMatters = "代码一旦被分享、提交或截图，拿到它的人就能用你的密钥花你的钱。",
        Trust = "DeepSeek、阿里云、AWS 的控制台都在显眼位置写着同一句：密钥不要写进代码。",
        ManualCheck = "在编辑器里按 Ctrl+F 搜 sk-，再搜 AKIA。",
        ChallengeForHuman = "问 AI：这条密钥是从环境变量读的，还是直接写在这一行？",
        Detail = "41 个文件，命中 1 处  例: src/utils/request.ts:8",
    },
};

var summary = new SummaryDto
{
    Total = 1,
    Red = 1,
    Yellow = 0,
    Green = 0,
};

var sample = new ReportDto
{
    RunId = "seed-001",
    Title = "这次被拦下的东西",
    GeneratedAt = DateTimeOffset.Now.ToString("o"),
    //避免了时差问题，和避免了是对象还是字符串的争议
    Source = "程序/工具/check.mjs",
    Summary = summary,
    Items = items,
};

// ① 最新一份：路径里没有参数
app.MapGet("/api/reports/latest", () => new
{
    code = 0,
    message = "ok",
    data = sample,
});

app.MapGet("/api/reports/{runId}", (string runId) =>
{
    // 手动复制一份，只把 RunId 换掉
    var copy = new ReportDto
    {
        RunId = runId,
        Title = sample.Title,
        GeneratedAt = sample.GeneratedAt,
        Source = sample.Source,
        Summary = sample.Summary,
        Items = sample.Items,
    };

    return new { code = 0, message = "ok", data = copy };
});

app.MapPost("/api/reports", (CreateInput input) =>

{
    var runId = "seed-001"

    return new
    {
        code = 0,
        message = "ok",
        data = new { runId = runId, echo = input.ProjectPath }
    };
});
app.Run();

record ItemDto
{
    public string PageId { get; init; } = "";
    public string Status { get; init; } = "";
    public string Strength { get; init; } = "";
    public string Symptom { get; init; } = "";
    public string WhyItMatters { get; init; } = "";
    public string Trust { get; init; } = "";
    public string ManualCheck { get; init; } = "";
    public string ChallengeForHuman { get; init; } = "";
    public string? Detail { get; init; }
}

record SummaryDto
{
    public int Total { get; init; }
    public int Red { get; init; }
    public int Yellow { get; init; }
    public int Green { get; init; }
}

record ReportDto
{
    public string RunId { get; init; } = "";
    public string Title { get; init; } = "";
    public string GeneratedAt { get; init; } = "";
    public string Source { get; init; } = "";
    public SummaryDto Summary { get; init; } = new SummaryDto();
    public List<ItemDto> Items { get; init; } = new List<ItemDto>();
}

record CreateInput
{
    public string ProjectPath { get; init; } = "";
}
