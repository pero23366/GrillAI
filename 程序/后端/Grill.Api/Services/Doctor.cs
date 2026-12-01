using System.Diagnostics;
using Grill.Api.Models;
using System.Text;

namespace Grill.Api.Services;

public class Doctor
{
    private static readonly (string Id, string Label, string Exe, string Args)[] Deps =
   {
        ("dotnet", ".NET",    "dotnet", "--version"),
        ("node",   "Node.js", "node",   "-v"),
        ("git",    "git",     "git",    "--version"),
        ("npm",    "npm",     "npm",    "-v"),
    };

    public async Task<DoctorDto> RunAsync(string? projectPath)
    {
        // 四条同时跑。串行的话最坏 4×2 秒 = 8 秒，用户以为卡死了
        var tasks = Deps.Select(d => ProbeAsync(d.Id, d.Label, d.Exe, d.Args));
        var deps = await Task.WhenAll(tasks);

        return new DoctorDto
        {
            Deps = deps.ToList(),
            Agent = await ProbeAgentAsync(projectPath),
            CheckedAt = DateTimeOffset.Now.ToString("o"),
        };
    }
    private static async Task<DepStatusDto> ProbeAsync(string id, string label, string exe, string args)
    {
        // Windows 上 npm / node 实际是 .cmd 包装，直接 Process.Start("npm") 会抛 Win32Exception。
        // 套一层 cmd.exe /c 最省心：.cmd、.bat、exe 一视同仁
        var (file, argv) = OperatingSystem.IsWindows()
            ? ("cmd.exe", $"/c {exe} {args}")
            : (exe, args);

        Process? p = null;
        try
        {
            p = Process.Start(new ProcessStartInfo
            {
                FileName = file,
                Arguments = argv,
                UseShellExecute = false,        // 必须 false，否则 RedirectStandardOutput 无效、拿不到输出
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true,
                StandardOutputEncoding = Encoding.UTF8,   // 不设的话 Windows 下中文输出会乱码
                StandardErrorEncoding = Encoding.UTF8,// 别弹黑框
            });

            if (p is null) return new DepStatusDto { Id = id, Label = label };
            using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(2));
            var outTask = p.StandardOutput.ReadToEndAsync(cts.Token);
            var errTask = p.StandardError.ReadToEndAsync(cts.Token);

            var output = await outTask;
            _ = await errTask;

            await p.WaitForExitAsync(cts.Token);   // 必须等退出：只读完流、进程可能还在

            if (p.ExitCode != 0) return new DepStatusDto { Id = id, Label = label };
            return new DepStatusDto
            {
                Id = id,
                Label = label,
                Installed = true,
                // git --version 后面常跟一个换行，取第一行再去空格
                Version = output.Trim().Split('\n')[0].Trim(),
            };
        }
        catch
        {
            // 超时 / 命令不存在 / 权限不够 —— 对界面都是"没装"，
            // 不区分，是因为这里区分了用户也做不了别的
            try { p?.Kill(entireProcessTree: true); } catch { /* 已经退了，kill 会抛，忽略 */ }
            return new DepStatusDto { Id = id, Label = label };
        }
        finally
        {
            p?.Dispose();
        }
    }

    private static async Task<AgentStatusDto> ProbeAgentAsync(string? projectPath)
    {
        var cli = await ProbeAsync("codebuddy", "CodeBuddy CLI", "codebuddy", "--version");

        var dirExists = false;
        if (!string.IsNullOrWhiteSpace(projectPath))
        {
            try
            {
                dirExists = Directory.Exists(Path.Combine(projectPath, ".codebuddy"));
            }
            catch
            {
                // 路径里有非法字符（比如通配符）会抛，直接当不存在
            }
        }

        return new AgentStatusDto
        {
            CliInstalled = cli.Installed,
            Version = cli.Version,
            ProjectDirExists = dirExists,
            ProjectPath = projectPath ?? "",
        };
    }
}