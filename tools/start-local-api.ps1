param(
    [ValidateRange(1, 200)]
    [int]$MaxPreparations = 12,
    [ValidateRange(2, 8)]
    [int]$BatchSize = 4,
    [switch]$EnableMarketAnalysis = $true,
    [switch]$InitializeBudget,
    [ValidateRange(0, 200)]
    [Nullable[int]]$CallsAlreadyUsed,
    [string]$ArtifactsPath
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
if (Get-NetTCPConnection -State Listen -LocalPort 5100 -ErrorAction SilentlyContinue) {
    throw 'Port 5100 is already owned. Coordinate its owner before starting the API.'
}
$copilot = (Get-Command copilot -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
if ([IO.Path]::GetExtension($copilot) -in @('.cmd', '.bat')) {
    throw 'Install/use the standalone Copilot executable; the server will not invoke a shell shim.'
}
$versionText = (& $copilot --version | Out-String)
if ($LASTEXITCODE -ne 0 -or $versionText -notmatch 'GitHub Copilot CLI (\d+\.\d+\.\d+)\.') {
    throw 'Could not verify the installed Copilot CLI version.'
}
$version = $Matches[1]
$profileRoot = Join-Path $root '.local\copilot-writer\home'
New-Item -ItemType Directory -Path $profileRoot -Force | Out-Null
$budgetPath = Join-Path $profileRoot 'call-budget.json'
if ($PSBoundParameters.ContainsKey('CallsAlreadyUsed') -and !$InitializeBudget) {
    throw '-CallsAlreadyUsed is only valid with an explicit first -InitializeBudget.'
}
if (!(Test-Path -LiteralPath $budgetPath)) {
    if (!$InitializeBudget -or !$PSBoundParameters.ContainsKey('CallsAlreadyUsed') -or $CallsAlreadyUsed -gt $MaxPreparations) {
        throw 'No durable call budget exists. Explicit initialization requires -InitializeBudget and -CallsAlreadyUsed reconciled against prior/in-memory expenditure, not exceeding -MaxPreparations. This never restores account quota.'
    }
    $budget = @{ Limit = $MaxPreparations; Calls = [int]$CallsAlreadyUsed } | ConvertTo-Json -Compress
    $budgetTemporary = "$budgetPath.$([Guid]::NewGuid().ToString('N')).tmp"
    try {
        $budgetStream = [IO.File]::Open($budgetTemporary, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
        try {
            $bytes = [Text.Encoding]::UTF8.GetBytes($budget)
            $budgetStream.Write($bytes, 0, $bytes.Length)
            $budgetStream.Flush($true)
        } finally { $budgetStream.Dispose() }
        [IO.File]::Move($budgetTemporary, $budgetPath)
    } finally { if (Test-Path -LiteralPath $budgetTemporary) { Remove-Item -LiteralPath $budgetTemporary } }
} elseif ($InitializeBudget) {
    throw 'The budget already exists. Initialization never resets an existing allowance.'
}
$budget = Get-Content -LiteralPath $budgetPath -Raw | ConvertFrom-Json
if ($budget.Limit -ne $MaxPreparations -or $budget.Calls -lt 0 -or $budget.Calls -gt $budget.Limit) {
    throw 'Configured allowance differs from the durable budget or its contents are invalid. Review explicitly; it will not be reset/increased by this helper.'
}
$accountPath = Join-Path $env:USERPROFILE '.copilot\config.json'
$state = Get-Content -LiteralPath $accountPath -Raw | ConvertFrom-Json
$user = $state.lastLoggedInUser
if ($user.host -ne 'https://github.com' -or $user.login -notmatch '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$') {
    throw 'No supported signed-in Copilot account. Sign in with Copilot CLI before starting the API.'
}
# Account selectors only: credentials stay in the OS keychain, never copied.
$account = @{ host = $user.host; login = $user.login }
[IO.File]::WriteAllText((Join-Path $profileRoot 'config.json'),
    (@{ lastLoggedInUser = $account; loggedInUsers = @($account) } | ConvertTo-Json -Depth 3))
[IO.File]::WriteAllText((Join-Path $profileRoot 'settings.json'),
    '{"disableAllHooks":true,"extensions":{"enabled":false},"enabledMcpServers":[],"storeTokenPlaintext":false}')
[IO.File]::WriteAllText((Join-Path $profileRoot 'mcp-config.json'), '{"mcpServers":{}}')
$project = Join-Path $root 'backend\src\MarketTea.Api\MarketTea.Api.csproj'
$artifacts = if ([string]::IsNullOrWhiteSpace($ArtifactsPath)) {
    Join-Path $root '.local\local-reader-api'
} elseif ([IO.Path]::IsPathFullyQualified($ArtifactsPath)) {
    $ArtifactsPath
} else {
    Join-Path $root $ArtifactsPath
}
dotnet build $project --artifacts-path $artifacts --verbosity quiet
if ($LASTEXITCODE -ne 0) { throw 'API build failed; no replacement server was started.' }
$env:Editorial__Provider = 'copilot-cli'
$env:Editorial__CopilotExecutable = $copilot
$env:Editorial__CopilotHome = $profileRoot
$env:Editorial__Endpoint = $null
$env:Editorial__Model = 'auto'
$env:Editorial__ModelRevision = "copilot-cli-$version-auto-balance-v1"
$env:Editorial__ApiKey = $null
$env:Editorial__MaxPreparationsPerRun = [string]$MaxPreparations
$env:Editorial__BudgetPath = $budgetPath
$env:Editorial__BatchSize = [string]$BatchSize
$env:Editorial__EnableMarketAnalysis = [string]$EnableMarketAnalysis.IsPresent
$env:GH_TOKEN = $null
$env:GITHUB_TOKEN = $null
$env:COPILOT_GITHUB_TOKEN = $null
Write-Host "Durable Copilot allowance: $($budget.Calls)/$MaxPreparations already consumed; restart does not reset it. Up to $BatchSize complete stories per bounded Tea/ELI5/Investor batch. Optional analysis: $($EnableMarketAnalysis.IsPresent), only after all collected Tea completes. Remote inference uses account quota; cached results are reused."
$content = Join-Path $root 'backend\src\MarketTea.Api'
$assembly = Join-Path $artifacts 'bin\MarketTea.Api\debug\MarketTea.Api.dll'
dotnet $assembly --contentRoot $content --urls http://127.0.0.1:5100
if ($LASTEXITCODE -ne 0) { throw "Local API exited with code $LASTEXITCODE." }
