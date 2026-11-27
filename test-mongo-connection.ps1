# test-mongo-connection.ps1
# Diagnostics tool to verify MongoDB Atlas connectivity, DNS, IP whitelist & cluster status

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "    MongoDB Atlas Connectivity & Diagnostic Checker       " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Fetch current public IP
Write-Host "`n[1/4] Checking your current Public IP address..." -ForegroundColor Yellow
$publicIp = "Unknown"
try {
    $publicIp = (Invoke-RestMethod -Uri "https://api.ipify.org" -TimeoutSec 5).Trim()
    Write-Host "      Your current public IP is: $publicIp" -ForegroundColor Green
} catch {
    Write-Host "      Could not detect public IP automatically." -ForegroundColor DarkGray
}

# 2. Check DNS SRV Records
$clusterDomain = "gamageconstructionsclus.4vutw8r.mongodb.net"
Write-Host "`n[2/4] Resolving DNS SRV for $clusterDomain..." -ForegroundColor Yellow
$srvHost = "_mongodb._tcp.$clusterDomain"
$shardHost = "ac-367sjp3-shard-00-00.4vutw8r.mongodb.net"

try {
    $nslookup = nslookup -type=SRV $srvHost 2>&1 | Out-String
    if ($nslookup -match "svr hostname\s+=\s+([a-zA-Z0-9\.\-]+)") {
        $shardHost = $matches[1]
        Write-Host "      DNS resolved successfully! Shard endpoint: $shardHost" -ForegroundColor Green
    } else {
        Write-Host "      Using default shard: $shardHost" -ForegroundColor DarkGray
    }
} catch {
    Write-Host "      DNS query failed: $($_.Exception.Message)" -ForegroundColor Red
}

# 3. Test TLS Connection to Shard
Write-Host "`n[3/4] Testing TLS handshake with MongoDB Atlas shard ($shardHost:27017)..." -ForegroundColor Yellow

$testResult = python "$PSScriptRoot\test_atlas.py" $shardHost 27017 2>&1 | Out-String
$testResult = $testResult.Trim()

if ($testResult.StartsWith("SUCCESS:")) {
    $tlsVer = $testResult.Substring(8)
    Write-Host "      SUCCESS! Connected to MongoDB Atlas via TLS ($tlsVer)." -ForegroundColor Green
    Write-Host "      MongoDB Atlas firewall is allowing your connection." -ForegroundColor Green
} elseif ($testResult.StartsWith("ERROR_IP_WHITELIST:")) {
    Write-Host "      BLOCKED: MongoDB Atlas rejected the connection with TLS alert internal error!" -ForegroundColor Red
    Write-Host "`n      >>> ROOT CAUSE & ACTION REQUIRED IN MONGODB ATLAS <<<" -ForegroundColor Red
    Write-Host "      1. Log in to MongoDB Atlas: https://cloud.mongodb.com" -ForegroundColor White
    Write-Host "      2. Navigate to: Security -> Network Access" -ForegroundColor White
    Write-Host "      3. Click '+ ADD IP ADDRESS'" -ForegroundColor White
    Write-Host "      4. Click 'ALLOW ACCESS FROM ANYWHERE' (0.0.0.0/0) or add your IP: $publicIp" -ForegroundColor White
    Write-Host "      5. Verify your cluster is ACTIVE (not Paused) in the Database Overview." -ForegroundColor White
    Write-Host "      6. Under 'Database Access', verify user 'Pasindu' exists with readWrite permissions." -ForegroundColor White
} else {
    Write-Host "      Connection response: $testResult" -ForegroundColor Yellow
}

# 4. Check Spring Boot Configuration
Write-Host "`n[4/4] Verifying Spring Boot Backend Configuration..." -ForegroundColor Yellow
$envPath = "$PSScriptRoot\backend\.env"
if (Test-Path $envPath) {
    Write-Host "      backend\.env file exists." -ForegroundColor Green
} else {
    Write-Host "      backend\.env not found, using application.properties defaults." -ForegroundColor DarkGray
}

$jarPath = "$PSScriptRoot\backend\target\goods-rental-management-backend-1.0.0-SNAPSHOT.jar"
if (Test-Path $jarPath) {
    Write-Host "      Built backend JAR is ready at: $jarPath" -ForegroundColor Green
} else {
    Write-Host "      Backend JAR not found. Run 'mvn package' first." -ForegroundColor Yellow
}

Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host "To start the backend with Atlas: .\run-backend.ps1" -ForegroundColor Cyan
Write-Host "To start the frontend:          npm run dev" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
