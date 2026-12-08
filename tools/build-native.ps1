[CmdletBinding()]
param(
    [string]$OutputDirectory = ""
)

$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (!$OutputDirectory) {
    $OutputDirectory = Join-Path $root ('.local\native-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
}
if (![IO.Path]::IsPathRooted($OutputDirectory)) { $OutputDirectory = Join-Path $root $OutputDirectory }
$output = [IO.Path]::GetFullPath($OutputDirectory)
$allowed = [IO.Path]::GetFullPath((Join-Path $root '.local')) + [IO.Path]::DirectorySeparatorChar
if (!$output.StartsWith($allowed, [StringComparison]::OrdinalIgnoreCase) -or (Test-Path -LiteralPath $output)) {
    throw 'Choose a new, non-existing output directory under this checkout''s .local folder.'
}
$gitRoot = & git -C $root rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($gitRoot) -ne $root) {
    throw 'The build root must be the current Git worktree.'
}
$source = Join-Path $output 'source'
$app = Join-Path $output 'app'
New-Item -ItemType Directory -Path $source -Force | Out-Null
$paths = & git -c core.quotepath=false -C $root ls-files --cached --others --exclude-standard
if ($LASTEXITCODE -ne 0) { throw 'Could not inventory public source files.' }
foreach ($relative in $paths) {
    if ([IO.Path]::GetFileName($relative) -eq '.env.example') { continue }
    if ($relative -match '(^|[\\/])(\.agent-context|\.env[^\\/]*|node_modules|\.git|\.local)([\\/]|$)') {
        throw 'Private or generated input found in the source inventory; no bundle was published.'
    }
    $original = Join-Path $root $relative
    if (!(Test-Path -LiteralPath $original -PathType Leaf)) { continue }
    $target = Join-Path $source $relative
    New-Item -ItemType Directory -Path (Split-Path -Parent $target) -Force | Out-Null
    Copy-Item -LiteralPath $original -Destination $target
}
$oldOrigin = $env:NEXT_PUBLIC_API_ORIGIN
$oldBase = $env:NEXT_PUBLIC_BASE_PATH
$oldTelemetry = $env:NEXT_TELEMETRY_DISABLED
Push-Location $source
try {
    $env:NEXT_PUBLIC_API_ORIGIN = '/'
    $env:NEXT_PUBLIC_BASE_PATH = ''
    $env:NEXT_TELEMETRY_DISABLED = '1'
    & npm run build --workspace '@market-tea/web' -- --webpack
    if ($LASTEXITCODE -ne 0) { throw 'The isolated frontend build failed.' }
    & dotnet publish backend\src\MarketTea.Api\MarketTea.Api.csproj --configuration Release --output $app --artifacts-path (Join-Path $output 'build') --verbosity minimal
    if ($LASTEXITCODE -ne 0) { throw 'The isolated backend publish failed.' }
    Copy-Item -LiteralPath (Join-Path $source 'frontend\market-tea-web\out') -Destination (Join-Path $app 'wwwroot') -Recurse
    Write-Output "Built local .NET host: $app"
    Write-Output "Run from $app with: dotnet MarketTea.Api.dll --urls http://127.0.0.1:5100"
    Write-Output 'Do not replace an active process. Model configuration and runtime/weights are separate; nothing was downloaded or started.'
}
finally {
    Pop-Location
    $env:NEXT_PUBLIC_API_ORIGIN = $oldOrigin
    $env:NEXT_PUBLIC_BASE_PATH = $oldBase
    $env:NEXT_TELEMETRY_DISABLED = $oldTelemetry
}
