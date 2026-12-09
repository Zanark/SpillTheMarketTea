param(
    [Parameter(Mandatory)]
    [string]$JobPath,
    [switch]$Resume,
    [switch]$Inspect
)

$ErrorActionPreference = 'Stop'
if ($Inspect -and -not $Resume) { throw 'Inspection requires -Resume; it never creates a new job.' }
$root = Split-Path $PSScriptRoot -Parent
$job = [IO.Path]::GetFullPath($JobPath, $root)
$source = Join-Path $root 'backend\src\MarketTea.Api\.local'
$profileRoot = Join-Path $root '.local\copilot-writer\home'
$copilot = (Get-Command copilot -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
if ([IO.Path]::GetExtension($copilot) -in @('.cmd', '.bat')) {
    throw 'The batch job requires the standalone Copilot executable, not a shell shim.'
}
$versionText = (& $copilot --version | Out-String)
if ($LASTEXITCODE -ne 0 -or $versionText -notmatch 'GitHub Copilot CLI (\d+\.\d+\.\d+)\.') {
    throw 'Could not verify the installed Copilot CLI version.'
}
$revision = "copilot-cli-$($Matches[1])-auto-balance-v1"
$project = Join-Path $root 'backend\src\MarketTea.Preparation\MarketTea.Preparation.csproj'
$artifacts = Join-Path $root '.local\preparation-tool-build'
dotnet build $project --artifacts-path $artifacts --verbosity quiet
if ($LASTEXITCODE -ne 0) { throw 'Preparation tool build failed; no model was invoked.' }
$assembly = Join-Path $artifacts 'bin\MarketTea.Preparation\debug\MarketTea.Preparation.dll'
$arguments = @($assembly, $job, $source, $profileRoot, $copilot, $revision)
if ($Resume) { $arguments += '--resume' }
if ($Inspect) { $arguments += '--inspect' }
if ($Inspect) {
    Write-Host 'Inspection reads validated cache results only: no inference or additional quota use. It writes inspection.json, preserving the original job report and budget.'
}
else {
    Write-Host 'This explicitly starts/resumes a separately authorized finite snapshot job, not the exhausted API run. It uses Copilot quota, preserves existing Tea and never writes active API state. See the job report before publication.'
}
dotnet @arguments
if ($LASTEXITCODE -ne 0) { throw 'Preparation or inspection did not complete. Inspect retained reports and batch artifacts; nothing incomplete was published to the running reader.' }
