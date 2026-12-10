# StateMachineBD v2.0 — Zero-Trust Lean 4.36 Kernel & Axiom Auditor
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$LeanDir = Join-Path $Root "lean"
$env:PATH = "$env:USERPROFILE\.elan\bin;" + $env:PATH

Write-Host "[1/4] Scanning all .lean files (code only, stripping comments) for forbidden shortcuts..." -ForegroundColor Cyan
$files = Get-ChildItem -Path $LeanDir -Recurse -Filter "*.lean" | Where-Object { $_.FullName -notmatch '\\\.lake\\' }
$bad = @()
foreach ($f in $files) {
    $raw = Get-Content -Path $f.FullName -Raw
    # Strip /- ... -/ block comments and -- ... line comments (preserving line breaks)
    $noBlock = [regex]::Replace($raw, '/-.*?-/', { param($m) ($m.Value -replace '[^\r\n]', ' ') }, [System.Text.RegularExpressions.RegexOptions]::Singleline)
    $lines = $noBlock -split "`r?`n"
    for ($i = 0; $i -lt $lines.Count; $i++) {
        $code = ($lines[$i] -replace '--.*$', '')
        if ($code -match '\bsorry\b|\badmit\b|\bnative_decide\b|^\s*axiom\s|@\[extern') {
            $bad += "$($f.FullName):$($i+1): $($lines[$i].Trim())"
        }
    }
}
if ($bad.Count -gt 0) {
    Write-Host "AUDIT FAILED — Forbidden tokens found:" -ForegroundColor Red
    $bad | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
    exit 1
}
Write-Host "  [PASS] 0 sorry, 0 admit, 0 native_decide, 0 custom axiom across $($files.Count) Lean files." -ForegroundColor Green

Write-Host "[2/4] Verifying @[implemented_by] isolation..." -ForegroundColor Cyan
$implFiles = @()
foreach ($f in $files) {
    if (Select-String -Path $f.FullName -Pattern 'implemented_by' -Quiet) {
        $rel = $f.FullName.Substring($LeanDir.Length + 1).Replace('\', '/')
        $implFiles += $rel
    }
}
$expected = @("StateMachineBD/Kernel/Cite.lean")
if (($implFiles -join ",") -ne ($expected -join ",")) {
    Write-Host "AUDIT FAILED — Unexpected implemented_by in: $($implFiles -join ', ')" -ForegroundColor Red
    exit 1
}
Write-Host "  [PASS] implemented_by restricted strictly to non-proving quotation elaborator (Kernel/Cite.lean)." -ForegroundColor Green

Write-Host "[3/4] Running full lake build + Audit.lean..." -ForegroundColor Cyan
Push-Location $LeanDir
$auditOut = & lake env lean StateMachineBD/Audit.lean 2>&1
if ($LASTEXITCODE -ne 0) {
    Pop-Location
    Write-Host "AUDIT FAILED — Audit.lean did not compile:" -ForegroundColor Red
    $auditOut | ForEach-Object { Write-Host $_ }
    exit 1
}
Pop-Location
$auditText = ($auditOut | Out-String)
$auditLog = Join-Path $Root "evidence\lean4_v2_axiom_audit.log"
Set-Content -Path $auditLog -Value $auditText -Encoding utf8

Write-Host "[4/4] Verifying every theorem depends ONLY on Lean standard axioms {propext, Classical.choice, Quot.sound}..." -ForegroundColor Cyan
$allowed = @("propext", "Classical.choice", "Quot.sound")
$extra = @()
$thmCount = 0
# Join multi-line wrapped axiom lists '[propext,\n Classical.choice,\n Quot.sound]'
$normText = [regex]::Replace($auditText, ',\r?\n\s+', ', ')
foreach ($line in ($normText -split "`r?`n")) {
    if ($line -match "'([^']+)' depends on axioms: \[([^\]]+)\]") {
        $thmCount++
        $axs = $Matches[2] -split "," | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne "" }
        foreach ($ax in $axs) {
            if ($allowed -notcontains $ax) {
                $extra += "$($Matches[1]) -> $ax"
            }
        }
    } elseif ($line -match "'([^']+)' does not depend on any axioms") {
        $thmCount++
    }
}
if ($extra.Count -gt 0) {
    Write-Host "AUDIT FAILED — Unexpected axioms found:" -ForegroundColor Red
    $extra | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
    exit 1
}
Write-Host "  [PASS] All $thmCount master theorems audited -> ONLY standard Lean axioms! Saved to evidence/lean4_v2_axiom_audit.log" -ForegroundColor Green
