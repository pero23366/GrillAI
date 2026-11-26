using System.Collections.Concurrent;
using System.Text.Json;
using Grill.Api.Models;

namespace Grill.Api.Services;

/// <summary>
/// 报告的存取。两处：内存（本次进程内秒查）+ 磁盘（活过重启）。
/// 落盘位置 <c>数据/runs/{runId}.json</c>，一个 runId 一个文件。
/// </summary>
public class ReportStore
{
    private readonly ConcurrentDictionary<string, ReportDto> _map = new();
    private readonly ILogger<ReportStore> _log;
    private readonly string _dir;

    // 落盘用的序列化规则：
    //   JsonSerializerDefaults.Web → 驼峰命名 + 读取时大小写不敏感。
    //   这两条必须和前端 types/report.ts 的字段名对得上，否则读回来全是 null。
    //   WriteIndented → 文件能被人工打开看，排查时不用再解析。
    private static readonly JsonSerializerOptions JsonOpts =
        new(JsonSerializerDefaults.Web) { WriteIndented = true };

    private ReportDto? _latest;

    public ReportStore(ILogger<ReportStore> log)
    {
        _log = log;
        _dir = ResolveRunDir();

        // 不存在就建。省掉「先手动准备目录」这一步，clone 下来直接能跑
        Directory.CreateDirectory(_dir);

        _log.LogInformation("报告落盘目录：{Dir}", _dir);
    }

    /// <summary>
    /// 「最新一份」。内存有就用内存；重启后内存空了，就翻磁盘找文件最新的那个。
    /// </summary>
    public ReportDto? Latest
    {
        get
        {
            if (_latest is not null) return _latest;
            _latest = LoadLatestFromDisk();
            return _latest;
        }
    }

    public void Save(ReportDto report)
    {
        // 先落内存：本次请求立刻可查，不依赖磁盘
        _map[report.RunId] = report;
        _latest = report;

        // 再落盘。不 try-catch：写失败就让请求报错。
        // 理由——持久化悄悄失败比检查失败更糟：用户以为存住了，重启后链接全废。
        var path = Path.Combine(_dir, report.RunId + ".json");
        File.WriteAllText(path, JsonSerializer.Serialize(report, JsonOpts));
    }

    public ReportDto? Get(string runId)
    {
        if (_map.TryGetValue(runId, out var cached)) return cached;

        // runId 来自 URL，必须挡住 ../ 之类的路径穿越
        if (!IsSafeRunId(runId)) return null;

        var path = Path.Combine(_dir, runId + ".json");

        if (!File.Exists(path)) return null;

        var report = JsonSerializer.Deserialize<ReportDto>(File.ReadAllText(path), JsonOpts);
        if (report is not null) _map[runId] = report;   // 读一次就缓存，下次不碰磁盘
        return report;
    }

    // 只放行字母、数字、连字符；长度封顶。
    // 生成的 runId 形如 run-20261125-182823-cc8fe5，完全落在这个范围内。
    private static bool IsSafeRunId(string runId) =>
        runId.Length is > 0 and <= 64 &&
        runId.All(c => char.IsAsciiLetterOrDigit(c) || c == '-');

    /// <summary>
    /// runId 是定宽的（run-yyyyMMdd-HHmmss-xxxxxx），文件名按字典序排就是时间序，
    /// 所以直接取最大的那个文件名，不用解析每个文件里的 GeneratedAt。
    /// </summary>
    private ReportDto? LoadLatestFromDisk()
    {
        var newest = Directory.EnumerateFiles(_dir, "run-*.json")
            //在 _dir 目录下枚举所有符合 run-*.json 通配符的文件完整路径。
            .OrderByDescending(p => Path.GetFileName(p))
            //取出每个路径的纯文件名（Path.GetFileName(p)），按降序排序。
                       .FirstOrDefault();
        //拿排序后的第一个文件路径；如果一个文件都没有，就得到 null

        if (newest is null) return null;

        try
        {
            return JsonSerializer.Deserialize<ReportDto>(File.ReadAllText(newest), JsonOpts);
            //try 块里读取 newest 文件内容并按 JsonOpts 反序列化为 ReportDto? 直接返回
        }

        catch (JsonException ex)
        {
            // 单个文件坏了不该让整个站点起不来
            _log.LogWarning(ex, "报告文件损坏，跳过：{File}", newest);
            return null;
        }
    }

    /// <summary>
    /// 从当前目录向上找含「数据」文件夹的那一层，当作仓库根。
    /// dotnet run 的当前目录是 程序/后端/Grill.Api，往上三层就是仓库根。
    /// 找不到就退回当前目录下新建，至少不会崩。
    /// </summary>
    private static string ResolveRunDir()
    {
        var dir = new DirectoryInfo(Directory.GetCurrentDirectory());

        while (dir is not null)
        {
            var data = Path.Combine(dir.FullName, "数据");
            if (Directory.Exists(data)) return Path.Combine(data, "runs");
            dir = dir.Parent;
        }

        return Path.Combine(Directory.GetCurrentDirectory(), "数据", "runs");
    }
}
