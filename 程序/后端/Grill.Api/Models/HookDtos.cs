namespace Grill.Api.Models;

/// 前端传进来的：只允许带一个项目路径。
/// 不接受命令、不接受文件内容 —— 那些由后端自己生成，前端无权指定
public class HookPlanInput
{
    public string ProjectPath { get; set; } = "";
}

/// 一次预演的结果。plan 用它，apply 也用同一份
public record HookPlan(
    string Target,            // 要写的文件完整路径，给用户看"写哪"
    string Before,            // 原文件内容；文件不存在时是空串
    string After,             // 合并之后的完整内容
    bool WillChange,          // 会不会真的改变文件
    bool AlreadyInstalled);   // 幂等命中的提示

/// apply 和 plan 的结果不一样：plan 关心"会变成什么"，
/// apply 还要交代"到底写没写、有没有留备份"
public record HookApplyResult(
    string Target,
    bool Changed,            // 这次真的写盘了吗
    bool AlreadyInstalled,   // 幂等命中，所以没写
    bool BackedUp,           // 有没有生成 .bak
    string After);           // 写完之后文件的内容
