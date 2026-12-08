$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
if (Get-NetTCPConnection -State Listen -LocalPort 5100 -ErrorAction SilentlyContinue) {
    throw 'Port 5100 is already owned. Coordinate its owner before starting the API.'
}
$health = Invoke-RestMethod 'http://127.0.0.1:8081/health' -TimeoutSec 5
$models = Invoke-RestMethod 'http://127.0.0.1:8081/v1/models' -TimeoutSec 5
if ($health.status -ne 'ok' -or 'market-tea-qwen35-9b' -notin $models.data.id) {
    throw 'Start the reviewed local writer and wait for readiness before starting this API.'
}
$project = Join-Path $root 'backend\src\MarketTea.Api\MarketTea.Api.csproj'
$artifacts = Join-Path $root '.local\local-reader-api'
dotnet build $project --artifacts-path $artifacts --verbosity quiet
if ($LASTEXITCODE -ne 0) { throw 'API build failed; no replacement server was started.' }
$env:Editorial__Endpoint = 'http://127.0.0.1:8081/v1/chat/completions'
$env:Editorial__Model = 'market-tea-qwen35-9b'
$env:Editorial__ModelRevision = 'qwen3.5-9b-q3_k_m-8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393'
$env:Editorial__ApiKey = $null
$content = Join-Path $root 'backend\src\MarketTea.Api'
$assembly = Join-Path $artifacts 'bin\MarketTea.Api\debug\MarketTea.Api.dll'
dotnet $assembly --contentRoot $content --urls http://127.0.0.1:5100
if ($LASTEXITCODE -ne 0) { throw "Local API exited with code $LASTEXITCODE." }
