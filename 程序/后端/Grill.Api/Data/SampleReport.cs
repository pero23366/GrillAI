using Grill.Api.Models;

namespace Grill.Api.Data;

// 临时数据源。等接上 工具/check.mjs 之后，这个类会被整个删掉
public static class SampleReport
{
    public static readonly ReportDto Sample = new ReportDto
    {
        RunId = "seed-001",
        Title = "这次被拦下的东西",
        GeneratedAt = DateTimeOffset.Now.ToString("o"),
        Source = "程序/工具/check.mjs",
        Summary = new SummaryDto
        {
            Total = 1,
            Red = 1,
            Yellow = 0,
            Green = 0,
        },
        Items = new List<ItemDto>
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
        },
    };
}
