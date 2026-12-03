namespace Grill.Api.Options;
// 三个「打包之后就会变」的路径，全项目只从这里读。
public sealed class AppPaths
{
    public required string ToolsDir { get; init; }

    public required string NodeExe { get; init; }

    public required string DataDir { get; init; }

    //绝对路径转相对路径。配置优先，动态查询
    public static AppPaths From(IConfiguration cfg, IWebHostEnvironment env)
    {

        var toolsDir = cfg["tools-dir"] ?? Path.GetFullPath(

             Path.Combine(env.ContentRootPath, "..", "..", "工具"));

        var node = cfg["node"] ?? "node";

        var dataDir = cfg["data-dir"] ?? FindRepoDataDir();

        return new AppPaths
        {
            ToolsDir = Path.GetFullPath(toolsDir),
            NodeExe = node,
            DataDir = Path.GetFullPath(dataDir),
        };
    }
    private static string FindRepoDataDir()
    {
        var dir = new DirectoryInfo(Directory.GetCurrentDirectory());
        while (dir is not null)
        {
            var data = Path.Combine(dir.FullName, "数据");
            if (Directory.Exists(data)) return data;
            dir = dir.Parent;
        }
        return Path.Combine(Directory.GetCurrentDirectory(), "数据");
    }
}