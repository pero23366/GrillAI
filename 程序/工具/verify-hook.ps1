# 用法：后端跑起来后 → powershell -File 程序/工具/verify-hook.ps1
$ErrorActionPreference = 'Stop'
$base = 'http://localhost:5000/api'
$proj = Join-Path $env:TEMP 'grill-probe'
$dir  = Join-Path $proj '.codebuddy'
$file = Join-Path $dir 'settings.json'
$bak  = "$file.bak"
$fail = 0

try { Invoke-RestMethod "$base/health" | Out-Null }
catch { Write-Host '后端没起来，先 cd 程序/桌面/server && npm run build && node ../resources/server/server.mjs' -ForegroundColor Red; exit 1 }

function Post($path, $proj) {
    $b = @{ projectPath = $proj } | ConvertTo-Json
    Invoke-RestMethod "$base/hook/$path" -Method Post `
        -ContentType 'application/json; charset=utf-8' `
        -Body ([Text.Encoding]::UTF8.GetBytes($b))
}
function Ours {
    if (!(Test-Path $file)) { return 0 }
    (Select-String -Path $file -Pattern 'grill-stop\.mjs' -AllMatches).Matches.Count
}
function Check($name, $ok) {
    if ($ok) { Write-Host "PASS  $name" -ForegroundColor Green }
    else     { Write-Host "FAIL  $name" -ForegroundColor Red; $script:fail++ }
}
function Reset {
    Remove-Item -Recurse -Force $dir -ErrorAction SilentlyContinue
    New-Item -ItemType Directory -Force $proj | Out-Null
}

# ① 空项目：建目录、写文件、不留 bak
Reset
$r = Post 'apply' $proj
Check '空项目 apply 生效'          ($r.data.changed -eq $true)
Check '目录与文件被创建'          ((Test-Path $file) -and (Ours) -eq 1)
Check '原本无文件就不留 .bak'     (-not (Test-Path $bak))

# ② 幂等装
$t1 = (Get-Item $file).LastWriteTime
$r  = Post 'apply' $proj
Check '重复 apply 不写盘'          ($r.data.changed -eq $false -and $r.data.alreadyInstalled -eq $true)
Check '重复 apply 时间没变'        ((Get-Item $file).LastWriteTime -eq $t1)
Check '我们那条仍然是 1 个'        ((Ours) -eq 1)

# ③ 别人的 hook 不能被吃掉 + 备份
Reset
New-Item -ItemType Directory -Force $dir | Out-Null
[IO.File]::WriteAllText($file, '{"hooks":{"Stop":[{"hooks":[{"type":"command","command":"node other.mjs"}]}]}}')
$r = Post 'apply' $proj
Check '别人的 hook 还在'           ((Get-Content $file -Raw) -match 'other\.mjs')
Check '这次生成 .bak'              ($r.data.backedUp -eq $true -and (Test-Path $bak))

# ④ 删除：只删我们那条 + 逐字节还原
$r = Post 'remove' $proj
Check 'remove 后我们那条没了'      ((Ours) -eq 0)
Check '别人的 hook 仍然在'         ((Get-Content $file -Raw) -match 'other\.mjs')
Check '与 .bak 逐字节相同'         ((Get-FileHash $file).Hash -eq (Get-FileHash $bak).Hash)

# ⑤ 幂等删
$t2 = (Get-Item $file).LastWriteTime
$r  = Post 'remove' $proj
Check '重复 remove 不写盘'         ($r.data.changed -eq $false)
Check '重复 remove 时间没变'       ((Get-Item $file).LastWriteTime -eq $t2)

# ⑥ 空壳清理
Reset
Post 'apply' $proj | Out-Null
Post 'remove' $proj | Out-Null
Check '空项目 remove 删掉整个文件' (-not (Test-Path $file))

Write-Host ''
if ($fail -eq 0) { Write-Host '14 项全过' -ForegroundColor Green }
else             { Write-Host "$fail 项失败" -ForegroundColor Red; exit 1 }
