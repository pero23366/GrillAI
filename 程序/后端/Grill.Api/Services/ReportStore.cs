using System.Collections.Concurrent;
using Grill.Api.Models;

namespace Grill.Api.Services;

public class ReportStore
{
    // 内存里存，重启就没。开发期够用，以后换成文件/数据库
    private readonly ConcurrentDictionary<string, ReportDto> _map = new();

    public ReportDto? Latest { get; private set; }

    public void Save(ReportDto report)
    {
        _map[report.RunId] = report;
        Latest = report;
    }

    public ReportDto? Get(string runId)
    {
        return _map.TryGetValue(runId, out var report) ? report : null;
    }
}
