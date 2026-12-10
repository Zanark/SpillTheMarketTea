param(
    [ValidateRange(0, 200)]
    [int]$MaxPreparations = 12,
    [ValidateRange(2, 8)]
    [int]$BatchSize = 4,
    [switch]$EnableMarketAnalysis = $true,
    [switch]$InitializeBudget,
    [switch]$EnableContinuousPreparation,
    [ValidateRange(0, 200)]
    [Nullable[int]]$CallsAlreadyUsed,
    [string]$ArtifactsPath,
    [string]$PriorityStoryUrl
)

$ErrorActionPreference = 'Stop'
function Read-UsageLedger([string]$Path) {
    $value = Get-Content -LiteralPath $Path -Raw | ConvertFrom-Json
    if (($value.Limit -isnot [int] -and $value.Limit -isnot [long]) -or
        ($value.Calls -isnot [int] -and $value.Calls -isnot [long]) -or
        $value.Limit -lt 0 -or $value.Limit -gt 200 -or
        $value.Calls -lt 0 -or $value.Calls -gt [int]::MaxValue -or
        ($value.Limit -gt 0 -and $value.Calls -gt $value.Limit)) {
        throw 'The durable usage ledger is invalid; it will not be reset.'
    }
    return $value
}
function Write-AtomicJsonFile([string]$Path, $Value, [bool]$Replace = $false) {
    $temporary = "$Path.$([Guid]::NewGuid().ToString('N')).tmp"
    try {
        $stream = [IO.File]::Open($temporary, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
        try {
            $bytes = [Text.Encoding]::UTF8.GetBytes(($Value | ConvertTo-Json -Depth 6 -Compress))
            $stream.Write($bytes, 0, $bytes.Length)
            $stream.Flush($true)
        } finally { $stream.Dispose() }
        [IO.File]::Move($temporary, $Path, $Replace)
    } finally { if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary } }
}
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
if ($EnableContinuousPreparation) {
    if ($PSBoundParameters.ContainsKey('MaxPreparations') -and $MaxPreparations -ne 0) {
        throw 'Continuous preparation uses -MaxPreparations 0, not another bounded allowance.'
    }
    $MaxPreparations = 0
}
if ($PSBoundParameters.ContainsKey('CallsAlreadyUsed') -and !$InitializeBudget) {
    throw '-CallsAlreadyUsed is only valid with an explicit first -InitializeBudget.'
}
if (!(Test-Path -LiteralPath $budgetPath)) {
    if (!$InitializeBudget -or !$PSBoundParameters.ContainsKey('CallsAlreadyUsed') -or
        ($MaxPreparations -gt 0 -and $CallsAlreadyUsed -gt $MaxPreparations)) {
        throw 'No durable call budget exists. Explicit initialization requires -InitializeBudget and -CallsAlreadyUsed reconciled against prior/in-memory expenditure, not exceeding -MaxPreparations. This never restores account quota.'
    }
    Write-AtomicJsonFile $budgetPath @{ Limit = $MaxPreparations; Calls = [int]$CallsAlreadyUsed }
} elseif ($InitializeBudget) {
    throw 'The budget already exists. Initialization never resets an existing allowance.'
}
$budget = Read-UsageLedger $budgetPath
if ($EnableContinuousPreparation -and $budget.Limit -gt 0) {
    $ownership = [IO.File]::Open("$budgetPath.lock", [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
    try {
        $budget = Read-UsageLedger $budgetPath
        [IO.File]::Copy($budgetPath, "$budgetPath.bounded-$([Guid]::NewGuid().ToString('N')).json")
        Write-AtomicJsonFile $budgetPath @{ Limit = 0; Calls = [int]$budget.Calls } $true
        $budget = Read-UsageLedger $budgetPath
    } finally { $ownership.Dispose() }
}
if ($budget.Limit -ne $MaxPreparations) {
    throw 'Configured allowance differs from the durable budget or its contents are invalid. Review explicitly; it will not be reset/increased by this helper.'
}
$sessionPath = Join-Path $profileRoot 'preparation-session.json'
if (!(Test-Path -LiteralPath $sessionPath)) {
    Write-AtomicJsonFile $sessionPath @{ Id = [Guid]::NewGuid().ToString('D'); Purpose = 'market-tea-preparation' }
}
$session = Get-Content -LiteralPath $sessionPath -Raw | ConvertFrom-Json
$parsedSession = [Guid]::Empty
if (![Guid]::TryParseExact([string]$session.Id, 'D', [ref]$parsedSession) -or $session.Purpose -ne 'market-tea-preparation') {
    throw 'The isolated preparation session identity is invalid; it was not replaced.'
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
$env:Editorial__SessionId = [string]$session.Id
$env:Editorial__PriorityStoryUrl = $PriorityStoryUrl
$env:Editorial__EnableMarketAnalysis = [string]$EnableMarketAnalysis.IsPresent
$env:GH_TOKEN = $null
$env:GITHUB_TOKEN = $null
$env:COPILOT_GITHUB_TOKEN = $null
$usagePolicy = if ($MaxPreparations -eq 0) { 'continuous: no application call cap; provider/account limits still apply' } else { "bounded: $MaxPreparations calls" }
Write-Host "Copilot usage: $($budget.Calls) invocations recorded; $usagePolicy. One isolated reusable session and serialized provider slot serve Tea/ELI5/Investor and independent stock-analysis batches without waiting for the entire news backlog. Restart never resets usage; cached results are reused."
$content = Join-Path $root 'backend\src\MarketTea.Api'
$assembly = Join-Path $artifacts 'bin\MarketTea.Api\debug\MarketTea.Api.dll'
dotnet $assembly --contentRoot $content --urls http://127.0.0.1:5100
if ($LASTEXITCODE -ne 0) { throw "Local API exited with code $LASTEXITCODE." }
