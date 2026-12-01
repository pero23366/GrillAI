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
        if (Validate(input.ProjectPath) is string err)
            return BadRequest(ApiResult<HookPlan>.Fail(err));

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

    /// POST /api/hook/apply —— 真的写盘。只在用户看过 plan 之后才该被调用
    [HttpPost("apply")]
    public ActionResult<ApiResult<HookApplyResult>> Apply([FromBody] HookPlanInput input)
    {
        if (Validate(input.ProjectPath) is string err)
            return BadRequest(ApiResult<HookApplyResult>.Fail(err));

        try
        {
            return Ok(ApiResult<HookApplyResult>.Success(_installer.Apply(input.ProjectPath)));
        }
        catch (JsonException ex)
        {
            return BadRequest(ApiResult<HookApplyResult>.Fail(
                $"settings.json 解析失败，为避免覆盖你的配置，这次没有写：{ex.Message}"));
        }
        catch (Exception ex)
        {
            // 权限不够、文件被占用 —— 这时可能已经写了半个，但 .bak 在，
            // 让用户知道"可以手动恢复"，比只说"失败"有用
            return StatusCode(500, ApiResult<HookApplyResult>.Fail(
                $"写入失败：{ex.Message}（若文件已被改动，可用同目录下的 settings.json.bak 恢复）"));
        }
    }
    /// POST /api/hook/remove —— 只撤销我们那一条，其他 hook 一条不动
    [HttpPost("remove")]
    public ActionResult<ApiResult<HookApplyResult>> Remove([FromBody] HookPlanInput input)
    {
        if (Validate(input.ProjectPath) is string err)
            return BadRequest(ApiResult<HookApplyResult>.Fail(err));

        try
        {
            return Ok(ApiResult<HookApplyResult>.Success(_installer.Remove(input.ProjectPath)));
        }
        catch (JsonException ex)
        {
            return BadRequest(ApiResult<HookApplyResult>.Fail(
                $"settings.json 解析失败，为避免破坏你的配置，这次没有改：{ex.Message}"));
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResult<HookApplyResult>.Fail($"删除失败：{ex.Message}"));
        }
    }



    /// 返回 null 表示通过；返回字符串就是给用户看的原因
    private static string? Validate(string path)
    {
        if (string.IsNullOrWhiteSpace(path))
            return "projectPath 不能为空";

        if (!Directory.Exists(path))
            return $"目录不存在：{path}";

        return null;
    }

}
