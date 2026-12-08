param([ValidateRange(1, 4)][int]$Threads = 4)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$runtime = Join-Path $root '.local\writer-runtime\b13075\bin\llama-server.exe'
$model = Join-Path $root '.local\models\qwen3.5-9b\Qwen3.5-9B-Q3_K_M.gguf'
if (Get-NetTCPConnection -State Listen -LocalPort 8081 -ErrorAction SilentlyContinue) {
    throw 'Port 8081 is already owned. Do not start or replace another writer.'
}
if (!(Test-Path -LiteralPath $runtime) -or !(Test-Path -LiteralPath $model)) {
    throw 'Install the pinned runtime and licensed model described in chapter 8 first. Nothing is downloaded automatically.'
}
if ((Get-FileHash -LiteralPath $model -Algorithm SHA256).Hash -ne '8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393') {
    throw 'The model hash does not match the reviewed local writer.'
}
$free = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory * 1KB
if ($free -lt (Get-Item -LiteralPath $model).Length + 2GB) {
    throw 'Insufficient free RAM for the model plus minimum headroom. Do not stop unrelated processes.'
}
& $runtime --model $model --alias market-tea-qwen35-9b --host 127.0.0.1 --port 8081 `
    --ctx-size 4096 --parallel 1 --threads $Threads --threads-batch $Threads `
    --batch-size 256 --ubatch-size 128 --cache-ram 0 --poll 0 --poll-batch 0 `
    --gpu-layers 0 --prio -1 --no-webui --no-slots --no-agent --cors-origins localhost `
    --chat-template-kwargs '{"enable_thinking":false}' --reasoning-budget 0
if ($LASTEXITCODE -ne 0) { throw "Local writer exited with code $LASTEXITCODE." }
