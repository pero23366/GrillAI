using System.Text.Json;
using System.Text.Json.Nodes;
using Grill.Api.Models;

namespace Grill.Api.Services;

public class HookInstaller
{
    private readonly string _scriptPath;

    // 命令里的路径必须指向**本仓库**的 grill-stop.mjs，
    // 不是用户项目里的。装到别人的项目时，脚本仍然在我们这边
    public HookInstaller(IWebHostEnvironment env)
    {
        _scriptPath = Path.GetFullPath(
            Path.Combine(env.ContentRootPath, "..", "..", "工具", "hook", "grill-stop.mjs"));
    }

    public HookPlan Plan(string projectPath)
    {
        var target = Path.Combine(projectPath, ".codebuddy", "settings.json");

        var before = File.Exists(target) ? File.ReadAllText(target) : "";

        // 空文件当"还不存在"处理。有内容但解析不了就直接抛 ——
        // 绝不能把它当成空对象再写回去，那等于把用户原有的配置删了
        var root = string.IsNullOrWhiteSpace(before)
            ? new JsonObject()
            : JsonNode.Parse(before) as JsonObject
                ?? throw new JsonException("根节点不是一个对象");

        // 已经装过：原样返回，apply 看到 WillChange=false 就不会写盘
        if (HasOurHook(root))
            return new HookPlan(target, before, before, false, true);

        InsertOurHook(root);

        var after = root.ToJsonString(new JsonSerializerOptions
        {
            WriteIndented = true,
            // 默认编码器会把中文全转成 \uXXXX，用户路径里的中文就没法看了。
            // 这个 Encoder 只影响"输出是否转义"，写文件场景没有注入风险
            Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        });

        return new HookPlan(target, before, after, true, false);
    }

    /// 我们的 hook 在不在。只认 command 里含 grill-stop.mjs 的那条，
    /// 别的 hook 一律不算
    private static bool HasOurHook(JsonObject root)
    {
        if (root["hooks"]?["Stop"] is not JsonArray stops) return false;

        foreach (var group in stops)
        {
            if (group?["hooks"] is not JsonArray cmds) continue;

            foreach (var c in cmds)
            {
                var cmd = c?["command"]?.GetValue<string>();
                if (cmd is not null && cmd.Contains("grill-stop.mjs", StringComparison.OrdinalIgnoreCase))
                    return true;
            }
        }

        return false;
    }

    private void InsertOurHook(JsonObject root)
    {
        // 三种情况分开处理：没有就建、是对象就用、是别的东西就拒绝。
        // 第三行是关键 —— 硬覆盖会吃掉用户写错的配置，而用户不会知道
        JsonObject hooks;
        if (root["hooks"] is JsonObject existing) hooks = existing;
        else if (root["hooks"] is null) { hooks = new JsonObject(); root["hooks"] = hooks; }
        else throw new JsonException("hooks 不是一个对象");



        //这里完全按照真实环境（类似 Claude / CodeBuddy）的层级结构，
        //一层一层地搭积木：
        //Stop 数组 -> 组对象 -> hooks 数组 -> 具体的 command 对象。
        //没有错位，没有漏层。
        JsonArray stops;
        if (hooks["Stop"] is JsonArray arr) stops = arr;
        else if (hooks["Stop"] is null) { stops = new JsonArray(); hooks["Stop"] = stops; }
        else throw new JsonException("hooks.Stop 不是一个数组");

        // 结构照抄仓库里那份真的 settings.json：
        // Stop 数组 → matcher 组对象 → hooks 数组 → { type, command }
        stops.Add(new JsonObject
        {
            ["hooks"] = new JsonArray
            {
                new JsonObject
                {
                    ["type"] = "command",
                    // 正斜杠：JSON 里不用转义，node 在 Windows 上也认
                    ["command"] = $"node \"{_scriptPath.Replace('\\', '/')}\"",
                },
            },
        });
    }
}
