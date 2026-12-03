using System.Text.Json;
using System.Text.Json.Nodes;
using Grill.Api.Models;
using System.Text;
using Grill.Api.Options;

namespace Grill.Api.Services;

public class HookInstaller
{
    private readonly string _scriptPath;
    private readonly string _nodeExe;

    // 命令里的路径必须指向**本仓库**的 grill-stop.mjs，
    // 不是用户项目里的。装到别人的项目时，脚本仍然在我们这边
    public HookInstaller(AppPaths paths)
    {
        _scriptPath = Path.Combine(paths.ToolsDir, "hook", "grill-stop.mjs");
        _nodeExe = paths.NodeExe;
    }

    // 全类共用一个选项：缩进 2 空格、中文不转义。
    // 三处各写一份的话，迟早有一处忘了写 Encoder
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        WriteIndented = true,
        Encoder = System.Text.Encodings.Web.JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
    };

    /// 先写 .tmp 再改名。同分区内 Move 是原子的，
    /// 不会出现"写到一半，用户的配置文件成了半截"
    private static void WriteAtomic(string target, string content)
    {
        var tmp = target + ".tmp";
        try
        {
            // false = 不写 BOM。带 BOM 的 JSON 会让一部分解析器直接报错
            File.WriteAllText(tmp, content, new UTF8Encoding(false));
            File.Move(tmp, target, overwrite: true);
        }
        catch
        {
            try { File.Delete(tmp); } catch { /* 删不掉就算了，下次会覆盖 */ }
            throw;      // 交给 Controller 决定怎么告诉用户
        }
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

        var after = root.ToJsonString(JsonOpts);


        return new HookPlan(target, before, after, true, false);
    }

    public HookApplyResult Apply(string projectPath)
    {
        // 先走一遍 plan。预演和真写共用同一套逻辑，
        // 才不会出现"预演说会变、实际没变"这种不一致
        var plan = Plan(projectPath);

        // 已经装过：一个字节都不动。幂等不是"小心重复"，是"绝不重复"
        if (!plan.WillChange)
            return new HookApplyResult(plan.Target, false, plan.AlreadyInstalled, false, plan.Before);

        // .codebuddy 可能还不存在，这时才建目录 —— plan 阶段绝不建
        var dir = Path.GetDirectoryName(plan.Target)!;   // 一定有值，路径是我们自己拼的
        Directory.CreateDirectory(dir);

        // 备份只在"原来就有文件"时做。原来没有，就没有可回滚的东西，
        // 留一个空 .bak 只会让用户以为有备份
        var backedUp = false;
        if (File.Exists(plan.Target))
        {
            // 覆盖旧 bak：语义是"最近一次动手之前"。幂等保证了不会每 apply 一次就覆盖一次
            File.Copy(plan.Target, plan.Target + ".bak", overwrite: true);
            backedUp = true;
        }

        WriteAtomic(plan.Target, plan.After);

        return new HookApplyResult(plan.Target, true, false, backedUp, plan.After);
    }

    public HookApplyResult Remove(string projectPath)
    {
        var target = Path.Combine(projectPath, ".codebuddy", "settings.json");

        // 文件都没有，谈不上"移除成功"。changed=false 是实话
        if (!File.Exists(target))
            return new HookApplyResult(target, false, false, false, "");

        var before = File.ReadAllText(target);

        var root = JsonNode.Parse(before) as JsonObject
            ?? throw new JsonException("根节点不是一个对象");

        if (!RemoveOurHook(root))
            return new HookApplyResult(target, false, false, false, before);

        // 删空了就把容器一起收掉：留 {"hooks":{"Stop":[]}} 比没有更难解释
        if (root["hooks"] is JsonObject hooks)
        {
            if (hooks["Stop"] is JsonArray stops && stops.Count == 0)
                hooks.Remove("Stop");

            if (hooks.Count == 0)
                root.Remove("hooks");
        }

        // 整个文件空了 → 删文件，把项目恢复到"从来没有过这个文件"
        if (root.Count == 0)
        {
            File.Delete(target);
            return new HookApplyResult(target, true, false, false, "");
        }

        var after = root.ToJsonString(JsonOpts);

        // 关键一步：如果删完之后的语义和我们动手之前完全一样，
        // 直接把 .bak 拷回去。这样用户的原始缩进、字段顺序一个字节都没变 ——
        // 验收第 5 条"逐字节相同"只有这条路能满足，重新序列化永远做不到
        var bak = target + ".bak";
        if (File.Exists(bak))
        {
            try
            {
                if (JsonNode.DeepEquals(root, JsonNode.Parse(File.ReadAllText(bak))))
                {
                    File.Copy(bak, target, overwrite: true);
                    return new HookApplyResult(target, true, false, false, after);
                }
            }
            catch
            {
                // .bak 本身坏了，就不走"整份拷回"这条路，按普通写回处理
            }
        }

        WriteAtomic(target, after);
        return new HookApplyResult(target, true, false, false, after);
    }

    /// 只删含 grill-stop.mjs 的条目。别人的 hook 一条都不能碰
    private static bool RemoveOurHook(JsonObject root)
    {
        if (root["hooks"]?["Stop"] is not JsonArray stops) return false;

        var removed = false;

        // 倒着遍历：正着删会让后面的索引整体前移，跳过下一个元素 ——
        // 这是所有"边遍历边删除"里最常见的 bug
        for (var i = stops.Count - 1; i >= 0; i--)
        {
            if (stops[i]?["hooks"] is not JsonArray cmds) continue;

            // 一组里可能混着别人的和我们自己的 command，逐个看
            for (var j = cmds.Count - 1; j >= 0; j--)
            {
                var cmd = cmds[j]?["command"]?.GetValue<string>();
                if (cmd is null || !cmd.Contains("grill-stop.mjs", StringComparison.OrdinalIgnoreCase))
                    continue;

                cmds.RemoveAt(j);
                removed = true;
            }

            // 这一组的 hooks 空了 → 整组删掉，空组是垃圾
            if (cmds.Count == 0) stops.RemoveAt(i);
        }

        return removed;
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
                    ["command"] = $"\"{_nodeExe.Replace('\\', '/')}\" \"{_scriptPath.Replace('\\', '/')}\"",
                },
            },
        });
    }
}
