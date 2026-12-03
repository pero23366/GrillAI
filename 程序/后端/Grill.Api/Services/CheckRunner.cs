using System.Diagnostics;
using System.Text;
using Grill.Api.Options;

namespace Grill.Api.Services;

// 工具的原始结果：退出码 + 标准输出 + 标准错误
public record ToolResult(int ExitCode, string StdOut, string StdErr);

public class CheckRunner
{
    private readonly string _scriptPath;
    private readonly string _nodeExe;
    //先跑起来，并不一定是符合生产过程
    public CheckRunner(AppPaths paths)
    {
        // ContentRootPath = .../程序/后端/Grill.Api
        // 往上两级 = 程序/，再进 工具/
        _scriptPath = Path.GetFullPath(
            Path.Combine(paths.ToolsDir, "check.mjs"));
        _nodeExe = paths.NodeExe;
    }
    

    public async Task<ToolResult> RunAsync(string projectPath)
    {
        // ProcessStartInfo 描述「要启动什么进程、怎么启动」
        var psi = new ProcessStartInfo
        {
            FileName = _nodeExe,                  // 使用配置的 node 可执行文件
            RedirectStandardOutput = true,        // 把子进程的 stdout 接管过来
            RedirectStandardError = true,         // stderr 同理
            UseShellExecute = false,              // 必须 false，否则无法重定向
            StandardOutputEncoding = Encoding.UTF8,  // 不设的话中文会乱码
            StandardErrorEncoding = Encoding.UTF8,
        };

        // ArgumentList 会替你处理引号：路径里有空格也不会被拆开
        psi.ArgumentList.Add(_scriptPath);
        psi.ArgumentList.Add("--project");
        psi.ArgumentList.Add(projectPath);
        psi.ArgumentList.Add("--json");

        using var process = new Process { StartInfo = psi };
        process.Start();

        // 必须「同时」读两个流。只读一个、另一个塞满缓冲区，进程会卡死
        var stdout = await process.StandardOutput.ReadToEndAsync();
        var stderr = await process.StandardError.ReadToEndAsync();

        await process.WaitForExitAsync();

        return new ToolResult(process.ExitCode, stdout, stderr);
    }
}
