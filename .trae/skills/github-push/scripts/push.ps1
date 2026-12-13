# Commit and push this project to GitHub over SSH.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File .\.trae\skills\github-push\scripts\push.ps1 [-Message "feat: xxx"]

param(
    [string]$Message = ""
)

$ErrorActionPreference = 'Continue'

# Walk up from the script directory until a .git folder is found (repo root)
$RepoRoot = $PSScriptRoot
while ($RepoRoot -and -not (Test-Path (Join-Path $RepoRoot '.git'))) {
    $parent = Split-Path -Parent $RepoRoot
    if ($parent -eq $RepoRoot) { break }
    $RepoRoot = $parent
}
$RemoteUrl = 'git@github.com:wuhuan-dev/taobao.git'
$RemoteName = 'github'
$Branch = 'main'

if (-not (Test-Path (Join-Path $RepoRoot '.git'))) {
    Write-Output "ERROR: not a git repo: $RepoRoot"
    exit 1
}

Write-Output "Repo: $RepoRoot"

if (-not $Message) {
    $Message = "chore: update project " + (Get-Date -Format 'yyyy-MM-dd HH:mm')
}

$existing = git -C $RepoRoot remote
if ($existing -contains $RemoteName) {
    git -C $RepoRoot remote set-url $RemoteName $RemoteUrl
} else {
    git -C $RepoRoot remote add $RemoteName $RemoteUrl
}
git -C $RepoRoot remote set-url $RemoteName $RemoteUrl
Write-Output ("Remote " + $RemoteName + " -> " + (git -C $RepoRoot remote get-url $RemoteName))

git -C $RepoRoot add -A
$staged = git -C $RepoRoot diff --cached --name-only
if ($staged) {
    Write-Output ("Staged files: " + ($staged -join ', '))
    git -C $RepoRoot commit -m $Message
    if ($LASTEXITCODE -ne 0) {
        Write-Output "ERROR: commit failed"
        exit 1
    }
} else {
    Write-Output "No changes to commit"
}

Write-Output "Pushing to $RemoteUrl ..."
git -C $RepoRoot push -u $RemoteName $Branch
if ($LASTEXITCODE -ne 0) {
    Write-Output "ERROR: push failed (exit $LASTEXITCODE)"
    exit 1
}

Write-Output "OK: pushed"
git -C $RepoRoot log --oneline -1
git -C $RepoRoot ls-remote $RemoteName $Branch
