using Grill.Api.Data;
using Grill.Api.Models;
using Microsoft.AspNetCore.Mvc;

namespace Grill.Api.Controllers;

[ApiController]
[Route("api/reports")]
public class ReportsController : ControllerBase
{
    [HttpGet("latest")]
    public ActionResult<ApiResult<ReportDto>> GetLatest()
    {
        return Ok(ApiResult<ReportDto>.Success(SampleReport.Sample));
    }

    [HttpGet("{runId}")]
    public IActionResult GetById(string runId)
    {
        return Ok(new
        {
            code = 0,
            message = "ok",
            data = SampleReport.Sample with { RunId = runId },
            //「拿 SampleReport.Sample 的一份拷贝，把 RunId 换成 runId，其余原样。」
            //减少前后端命名带来的差异
        });
    }

    [HttpPost]
    public IActionResult Create(CreateInput input)
    {
        return Ok(new
        {
            code = 0,
            message = "ok",
            data = new { runId = "seed-001", echo = input.ProjectPath },
        });
    }

}
