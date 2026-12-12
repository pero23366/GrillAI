# hook 输入实测（2026-12-12）

环境：CodeBuddy CLI 2.191.0 / agent_type=cli / model=deepseek-v4.1-flash

## 第一次 Stop（未被拦过）
stop_hook_active = false

## block 之后 2.3 秒，第二次 Stop
stop_hook_active = true
同一 session_id、同一 generation_id

## 结论
1. `stop_hook_active` 可靠，可直接判第一/第二次，无需自己计数。
2. `loop_count` 在 CLI 2.191.0 为 undefined（IDE 4.12.4 曾给 1）→ 不可用，不写进实现。
3. 第二次调用距第一次仅 2.3s → 第二次检查在收工路径上同步执行，界面需要"正在复检…"。
4. 同会话后续轮次 stop_hook_active 会重新归零 → check-first.json 会被覆盖，
   文件内需写 sessionId / generationId。
5. 可用字段：session_id、generation_id、cwd、last_assistant_message、permission_mode。
   cwd 在 IDE 里是 `d:/…`、CLI 里是 `d:\\…`，必须 path.resolve，不要字符串比较。

## check.mjs --json 形状
{ results:[{pageId,status,block,strength,detail,trust,symptom,
            whyItMatters,manualCheck,challenge,challengeForHuman}],
  summary:{total,red,yellow,green,block} }
失败时多一个 error，summary 全 0。

## 拦截条件（2026-12-12 决策 B：改为「红就拦」）

原定义：
    shouldBlock = status === 'red' && strength === 'strong'
    → 红色但 strength 为 medium/weak 的条目不会拦，也就没有第二次。

现定义（已定，第 2 步落地）：
    shouldBlock = status === 'red'
    → 任何红都拦、都有第二次；medium / weak 的红也进复检。

理由：红却因为"判据强度不足"被静默放行，等于把最该被质疑的东西漏在纸外。
多查一次可以等，但结果必须告诉用户可信到什么程度 ——
我们只保证"改完又判过一遍"，到底修没修好，交给用户去质疑。
