using Grill.Api.Models;
using Grill.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Grill.Api.Controllers;

[ApiController]
[Route("api/doctor")]                 // 整个控制器的前缀
public class DoctorController : ControllerBase
{
    private readonly Doctor _doctor;

    // 构造函数注入。Program.cs 里注册过才能注入，下一步就做
    public DoctorController(Doctor doctor)
    {
        _doctor = doctor;
    }

    /// GET /api/doctor?projectPath=D:/xxx
    /// projectPath 可以不传：不传就只查四样全局工具，agent 段的目录检查一定是 false
    [HttpGet]
    public async Task<ActionResult<ApiResult<DoctorDto>>> Get([FromQuery] string? projectPath)
    {
        var dto = await _doctor.RunAsync(projectPath);

        // 统一信封：code=0 表示业务成功。前端拦截器靠 code 判断，
        // 直接 return Ok(dto) 的话前端拿不到 data 那层
        return Ok(ApiResult<DoctorDto>.Success(dto));
    }
}
