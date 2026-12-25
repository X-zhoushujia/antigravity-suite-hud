<#
.SYNOPSIS
  One-click Windows installer for antigravity-suite-hud (Antigravity MCP App Plugin)
.DESCRIPTION
  Installs antigravity-suite-hud as a real directory (NOT an NTFS junction, which Antigravity ignores)
  into %USERPROFILE%\.gemini\config\plugins\antigravity-suite-hud.
.EXAMPLE
  powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1
#>
param(
  [switch]$ApplyCompanionPatch
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$repoRoot = Split-Path -Parent $PSScriptRoot
$dstDir   = Join-Path $env:USERPROFILE ".gemini\config\plugins\antigravity-suite-hud"

Write-Host "=== Installing antigravity-suite-hud v2.5.0 ===" -ForegroundColor Cyan

if (Test-Path -LiteralPath $dstDir) {
  $item = Get-Item -LiteralPath $dstDir -Force
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
    cmd /c rmdir "$dstDir" | Out-Null
  }
}
New-Item -ItemType Directory -Force -Path $dstDir | Out-Null

foreach ($rel in @("plugin.json", "mcp_config.json", "LICENSE", "README.md")) {
  $src = Join-Path $repoRoot $rel
  if (Test-Path -LiteralPath $src) { Copy-Item -LiteralPath $src -Destination (Join-Path $dstDir $rel) -Force }
}
foreach ($dir in @("assets", "bin", "ui", "skills", "design-system", "references", "scripts")) {
  $src = Join-Path $repoRoot $dir
  $dst = Join-Path $dstDir $dir
  if (Test-Path -LiteralPath $src) {
    New-Item -ItemType Directory -Force -Path $dst | Out-Null
    & robocopy $src $dst /MIR /XD screenshots .git node_modules /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Copy failed for $dir ($LASTEXITCODE)" }
  }
}

Write-Host "  [OK] Installed real plugin directory -> $dstDir" -ForegroundColor Green

if ($ApplyCompanionPatch) {
  $patcher = Join-Path $repoRoot "companion-patches\agy-beautify-safe-patch\apply_safe_patch.mjs"
  Write-Host "  [Patch] Applying optional companion safety patch to local agy-beautify..." -ForegroundColor Yellow
  node $patcher
}

Write-Host ""
Write-Host "Done! Restart Antigravity (or enable 'antigravity-suite-hud' under Customizations > Installed)." -ForegroundColor Green
Write-Host "Two native entries will appear side-by-side in the left sidebar & right '+' menu:" -ForegroundColor Cyan
Write-Host "  1. Google Suite HUD (Deep Sea / Song Night Ink / Song Xuan Paper)" -ForegroundColor White
Write-Host "  2. Beautify & i18n Console (Post-update shortcut recovery & 8 live hot-sync toggles)" -ForegroundColor White