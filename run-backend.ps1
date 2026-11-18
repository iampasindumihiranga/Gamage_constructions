# PowerShell script to run Spring Boot Backend
$ErrorActionPreference = "Stop"
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Starting Spring Boot Backend (http://localhost:8080)..." -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Set-Location "$PSScriptRoot\backend"

# Load .env file if available
$envFile = "$PSScriptRoot\backend\.env"
if (-not (Test-Path $envFile)) {
    $envFile = "$PSScriptRoot\.env"
}
if (Test-Path $envFile) {
    Write-Host "Loading environment from $envFile" -ForegroundColor Green
    Get-Content $envFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $varName = $parts[0].Trim()
            $varValue = $parts[1].Trim()
            if (-not [System.Environment]::GetEnvironmentVariable($varName)) {
                [System.Environment]::SetEnvironmentVariable($varName, $varValue, "Process")
            }
        }
    }
}

# Locate Maven if not in PATH
$mvnCmd = "mvn"
if (-not (Get-Command "mvn" -ErrorAction SilentlyContinue)) {
    $possiblePaths = @(
        "C:\Program Files\JetBrains\IntelliJ IDEA 2026.1.2\plugins\maven\lib\maven3\bin\mvn.cmd",
        "C:\Program Files\Apache NetBeans\java\maven\bin\mvn.cmd"
    )
    foreach ($p in $possiblePaths) {
        if (Test-Path $p) {
            $mvnCmd = $p
            break
        }
    }
}

if ($mvnCmd -ne "mvn" -or (Get-Command "mvn" -ErrorAction SilentlyContinue)) {
    & $mvnCmd spring-boot:run
} else {
    Write-Host "Maven command not found in PATH. Running packaged JAR with Java..." -ForegroundColor Yellow
    java -jar target\goods-rental-management-backend-1.0.0-SNAPSHOT.jar
}
