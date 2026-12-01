using System.Text.Json;
using Grill.Api.Models;
using Grill.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Grill.Api.Controllers;

[ApiController]
[Route("api/hook")]
public class HookController : ControllerBase
{
    private readonly HookInstaller _installer;

    public HookController(HookInstaller installer)
    {
        _installer = installer;
    }

    /// POST /api/hook/plan —— 只读预演。不写盘，不建目录
    [HttpPost("plan")]
    public ActionResult<ApiResult<HookPlan>> Plan([FromBody] HookPlanInput input)
    {
        // 前端只判形状（非空），存不存在的判断必须在后端做，
        // 因为只有后端能碰磁盘
        if (string.IsNullOrWhiteSpace(input.ProjectPath))
            return BadRequest(ApiResult<HookPlan>.Fail("projectPath 不能为空"));

        if (!Directory.Exists(input.ProjectPath))
            return BadRequest(ApiResult<HookPlan>.Fail($"目录不存在：{input.ProjectPath}"));

        try
        {
            return Ok(ApiResult<HookPlan>.Success(_installer.Plan(input.ProjectPath)));
        }
        catch (JsonException ex)
        {
            // 解析失败要如实告诉用户"我不敢动它"，而不是"安装失败"
            return BadRequest(ApiResult<HookPlan>.Fail(
                $"settings.json 解析失败，为避免覆盖你的配置，这次没有继续：{ex.Message}"));
        }
    }
}
