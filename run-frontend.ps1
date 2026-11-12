# PowerShell script to run React + Vite Frontend
$ErrorActionPreference = "Stop"
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Starting React + Vite Frontend (http://localhost:5173)..." -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

Set-Location "$PSScriptRoot\frontend"

npm run dev
