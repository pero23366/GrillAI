using Grill.Api.Data;
using Grill.Api.Models;
using Grill.Api.Services;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json;

namespace Grill.Api.Controllers;

[ApiController]
[Route("api/reports")]
public class ReportsController : ControllerBase
{
        private readonly CheckRunner _runner;
    private readonly ReportStore _store;

    public ReportsController(CheckRunner runner,ReportStore store)
        {
            _runner = runner;
        _store = store;
    }

        [HttpGet("latest")]
    public ActionResult<ApiResult<ReportDto>> GetLatest()
    {
        // 还没有任何一次扫描时，先用样本数据兜底
        var report = _store.Latest ?? SampleReport.Sample;
        return Ok(ApiResult<ReportDto>.Success(report));
    }
    

    [HttpGet("{runId}")]
    public IActionResult GetById(string runId)
    {
        var report = _store.Get(runId);

        if (report is null)
        {
            return NotFound(ApiResult<ReportDto>.Fail($"找不到这份报告（runId: {runId}）"));
        }

        return Ok(ApiResult<ReportDto>.Success(report));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResult<CreateResultDto>>> Create(CreateInput input)
    {
        if (string.IsNullOrWhiteSpace(input.ProjectPath))
        {
            return BadRequest(ApiResult<CreateResultDto>.Fail("projectPath 不能为空"));
        }

        if (!Directory.Exists(input.ProjectPath))
        {
            return BadRequest(ApiResult<CreateResultDto>.Fail($"目录不存在：{input.ProjectPath}"));
        }

        var tool = await _runner.RunAsync(input.ProjectPath);

        if (string.IsNullOrWhiteSpace(tool.StdOut))
        {
            return StatusCode(500, ApiResult<CreateResultDto>.Fail($"扫描工具没有输出。{tool.StdErr}"));
        }

        // 大小写不敏感：工具的 "results" 要能对上 Results
        var options = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
        var output = JsonSerializer.Deserialize<ToolOutput>(tool.StdOut, options);

        if (output is null)
        {
            return StatusCode(500, ApiResult<CreateResultDto>.Fail("扫描结果无法解析"));
        }

        if (!string.IsNullOrEmpty(output.Error))
        {
            return BadRequest(ApiResult<CreateResultDto>.Fail($"扫描失败：{output.Error}"));
        }

        var runId = $"run-{DateTimeOffset.Now:yyyyMMdd-HHmmss}-{Guid.NewGuid().ToString("N")[..6]}";

        var report = new ReportDto
        {
            RunId = runId,
            Title = "这次被拦下的东西",
            GeneratedAt = DateTimeOffset.Now.ToString("o"),
            Source = input.ProjectPath,
            Summary = new SummaryDto
            {
                Total = output.Summary.Total,
                Red = output.Summary.Red,
                Yellow = output.Summary.Yellow,
                Green = output.Summary.Green,
            },
            Items = output.Results.Select(r => new ItemDto
            {
                PageId = r.PageId,
                Status = r.Status,
                Strength = r.Strength,
                Symptom = StripProblemPrefix(r.Symptom),
                WhyItMatters = r.WhyItMatters,
                Trust = r.Trust,
                ManualCheck = r.ManualCheck,
                ChallengeForHuman = r.ChallengeForHuman,
                Detail = r.Detail,
            }).ToList(),
        };

        _store.Save(report);

        return Ok(ApiResult<CreateResultDto>.Success(new CreateResultDto { RunId = runId }));
    }
    private static string StripProblemPrefix(string text)
    {
        return text.StartsWith("问题：") ? text.Substring(3) : text;
    }
}
