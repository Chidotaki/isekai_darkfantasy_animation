# Uses an existing local Blender installation. No downloads or package installs.
[CmdletBinding()]
param(
    [ValidateSet('Build', 'Gate', 'Render', 'Encode')]
    [string]$Mode = 'Gate',
    [string]$BlenderPath
)
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$outputRoot = Join-Path $repoRoot 'out\voxel-cinematic-test-01'
$blendFile = Join-Path $outputRoot 'voxel-cinematic-test-01.blend'

if (-not $BlenderPath) {
    $command = Get-Command blender.exe -ErrorAction SilentlyContinue
    if ($command) { $BlenderPath = $command.Source }
    if (-not $BlenderPath) {
        $candidates = @(
            Get-ChildItem -Path "$env:ProgramFiles\Blender Foundation\Blender*\blender.exe" -ErrorAction SilentlyContinue
            Get-ChildItem -Path "$env:LOCALAPPDATA\Programs\Blender Foundation\Blender*\blender.exe" -ErrorAction SilentlyContinue
        ) | Sort-Object FullName -Descending
        if ($candidates) { $BlenderPath = ($candidates | Select-Object -First 1).FullName }
    }
}
if (-not $BlenderPath -or -not (Test-Path -LiteralPath $BlenderPath -PathType Leaf)) {
    throw 'Blender was not found. Supply -BlenderPath with the full path to an installed Blender 4.2+ blender.exe. Nothing has been rendered.'
}
$BlenderPath = (Resolve-Path -LiteralPath $BlenderPath).Path

function Invoke-LocalBlender([string[]]$Arguments) {
    & $BlenderPath @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Blender failed with exit code $LASTEXITCODE. See its output above." }
}
$startup = @('--background', '--factory-startup', '--disable-autoexec', '--threads', '2', '--python-exit-code', '1')
if ($Mode -eq 'Encode') {
    # Blender's bundled Python avoids requiring a separate Python installation.
    Invoke-LocalBlender ($startup + @('--python', (Join-Path $PSScriptRoot 'encode_delivery.py')))
    return
}
if ($Mode -eq 'Build' -or -not (Test-Path -LiteralPath $blendFile)) {
    Invoke-LocalBlender ($startup + @('--python', (Join-Path $PSScriptRoot 'verify_sources.py')))
    Invoke-LocalBlender ($startup + @('--python', (Join-Path $PSScriptRoot 'build_scene.py')))
    if ($Mode -eq 'Build') { Write-Host "Editable project: $blendFile"; return }
}
# Load the existing project; do not rebuild it or discard hand-edited animation.
Invoke-LocalBlender ($startup + @($blendFile, '--python', (Join-Path $PSScriptRoot 'render_project.py'), '--', $Mode.ToLowerInvariant()))
Write-Host "Output: $outputRoot"
