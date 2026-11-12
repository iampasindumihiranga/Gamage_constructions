# PowerShell script to run Spring Boot Backend
$ErrorActionPreference = "Stop"
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Starting Spring Boot Backend (http://localhost:8080)..." -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Set-Location "$PSScriptRoot\backend"

# Ensure DB_PASSWORD is set or prompt if needed
if (-not $env:DB_PASSWORD) {
    Write-Host "Note: DB_PASSWORD is not set in environment. Using default/empty." -ForegroundColor Yellow
}

# Locate Maven if not in PATH
$mvnCmd = "mvn"
if (-not (Get-Command "mvn" -ErrorAction SilentlyContinue)) {
    $possiblePaths = @(
        "C:\Program Files\Apache NetBeans\java\maven\bin\mvn.cmd",
        "C:\Program Files\JetBrains\IntelliJ IDEA 2026.1.2\plugins\maven\lib\maven3\bin\mvn.cmd"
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
