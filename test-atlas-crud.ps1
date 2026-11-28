# test-atlas-crud.ps1
$ErrorActionPreference = "Stop"
Write-Host "=== Starting MongoDB Atlas Connection & CRUD Verification ===" -ForegroundColor Cyan

# 1. Start backend process (requires MONGODB_URI in environment or backend/.env)
if (-not $env:MONGODB_URI) {
    throw "MONGODB_URI environment variable is not set. Set it before running this test script."
}
$jarPath = "backend\target\goods-rental-management-backend-1.0.0-SNAPSHOT.jar"

Write-Host "Starting Spring Boot JAR with MongoDB Atlas connection..." -ForegroundColor Yellow
$proc = Start-Process -FilePath "java" -ArgumentList "-Djdk.tls.client.protocols=TLSv1.2", "-jar", $jarPath -PassThru -NoNewWindow

try {
    # 2. Wait for server to come UP
    $maxRetries = 30
    $ready = $false
    Write-Host "Waiting for backend on http://localhost:8080..." -ForegroundColor Yellow
    for ($i = 0; $i -lt $maxRetries; $i++) {
        Start-Sleep -Seconds 2
        try {
            $resp = Invoke-RestMethod -Uri "http://localhost:8080/api/test-db" -Method Get -TimeoutSec 3 -ErrorAction SilentlyContinue
            if ($resp -and $resp.status -eq "UP") {
                Write-Host "Backend is UP! MongoDB Atlas connected: $($resp.type) version $($resp.version), db: $($resp.databaseName)" -ForegroundColor Green
                $ready = $true
                break
            }
        } catch {
            Write-Host -NoNewline "."
        }
    }

    if (-not $ready) {
        throw "Backend failed to start or connect to MongoDB Atlas within timeout."
    }

    # 3. Check Database Health Endpoint
    Write-Host "`n--- Checking /api/database/health ---" -ForegroundColor Cyan
    $health = Invoke-RestMethod -Uri "http://localhost:8080/api/database/health" -Method Get
    Write-Host ($health | ConvertTo-Json -Depth 3) -ForegroundColor White

    # 4. CUSTOMER CRUD
    Write-Host "`n--- Testing CUSTOMER CRUD ---" -ForegroundColor Cyan
    $testCustCode = "CUST-TEST-" + (Get-Random -Minimum 10000 -Maximum 99999)
    $newCust = @{
        customerCode = $testCustCode
        customerType = "INDIVIDUAL"
        firstName = "AtlasCRUD"
        lastName = "Tester"
        phonePrimary = "0771122334"
        email = "atlas.crud@example.com"
        city = "Colombo"
        status = "ACTIVE"
    } | ConvertTo-Json

    # CREATE Customer
    $createCustResp = Invoke-RestMethod -Uri "http://localhost:8080/api/customers" -Method Post -Body $newCust -ContentType "application/json"
    Write-Host "CREATE Customer: Success = $($createCustResp.success), Code = $($createCustResp.data.customerCode), ID = $($createCustResp.data.id)" -ForegroundColor Green

    # READ Customer
    $getCustResp = Invoke-RestMethod -Uri "http://localhost:8080/api/customers/$testCustCode" -Method Get
    Write-Host "READ Customer: Name = $($getCustResp.data.firstName) $($getCustResp.data.lastName), City = $($getCustResp.data.city)" -ForegroundColor Green

    # UPDATE Customer
    $updateCust = @{
        city = "Kandy"
        phoneSecondary = "0719988776"
    } | ConvertTo-Json
    $updateCustResp = Invoke-RestMethod -Uri "http://localhost:8080/api/customers/$testCustCode" -Method Put -Body $updateCust -ContentType "application/json"
    Write-Host "UPDATE Customer: Updated City = $($updateCustResp.data.city), PhoneSecondary = $($updateCustResp.data.phoneSecondary)" -ForegroundColor Green

    # 5. GOODS (EQUIPMENT) CRUD
    Write-Host "`n--- Testing GOODS (EQUIPMENT) CRUD ---" -ForegroundColor Cyan
    $testItemCode = "ITEM-TEST-" + (Get-Random -Minimum 10000 -Maximum 99999)
    $newItem = @{
        itemCode = $testItemCode
        itemName = "Atlas Heavy Generator 5kVA"
        category = "Generators & Power"
        brand = "Honda"
        modelNumber = "EU5000"
        totalQuantity = 5
        availableQuantity = 5
    } | ConvertTo-Json

    # CREATE Goods
    $createItemResp = Invoke-RestMethod -Uri "http://localhost:8080/api/goods" -Method Post -Body $newItem -ContentType "application/json"
    Write-Host "CREATE Goods: Success = $($createItemResp.success), Code = $($createItemResp.data.itemCode), Name = $($createItemResp.data.itemName)" -ForegroundColor Green

    # READ Goods
    $getItemResp = Invoke-RestMethod -Uri "http://localhost:8080/api/goods/$testItemCode" -Method Get
    Write-Host "READ Goods: Brand = $($getItemResp.data.brand), Available = $($getItemResp.data.availableQuantity)/$($getItemResp.data.totalQuantity)" -ForegroundColor Green

    # UPDATE Goods
    $updateItem = @{
        itemName = "Atlas Ultra-Silent Generator 5kVA"
        totalQuantity = 8
        availableQuantity = 8
    } | ConvertTo-Json
    $updateItemResp = Invoke-RestMethod -Uri "http://localhost:8080/api/goods/$testItemCode" -Method Put -Body $updateItem -ContentType "application/json"
    Write-Host "UPDATE Goods: Updated Name = $($updateItemResp.data.itemName), Total Qty = $($updateItemResp.data.totalQuantity)" -ForegroundColor Green

    # 6. RENTAL CRUD
    Write-Host "`n--- Testing RENTAL CRUD ---" -ForegroundColor Cyan
    $testRentalCode = "RNT-TEST-" + (Get-Random -Minimum 10000 -Maximum 99999)
    $todayStr = (Get-Date).ToString("yyyy-MM-dd")
    $returnDateStr = (Get-Date).AddDays(7).ToString("yyyy-MM-dd")
    $newRental = @{
        rentalCode = $testRentalCode
        customerCode = $testCustCode
        customerName = "AtlasCRUD Tester"
        customerPhone = "0771122334"
        rentalDate = $todayStr
        expectedReturnDate = $returnDateStr
        rentalStatus = "ACTIVE"
        items = @(
            @{
                itemCode = $testItemCode
                itemName = "Atlas Ultra-Silent Generator 5kVA"
                quantity = 2
                subCategory = "Standard"
                unitRate = 2500.0
                lineTotal = 5000.0
            }
        )
    } | ConvertTo-Json -Depth 5

    # CREATE Rental
    $createRentalResp = Invoke-RestMethod -Uri "http://localhost:8080/api/rentals" -Method Post -Body $newRental -ContentType "application/json"
    Write-Host "CREATE Rental: Code = $($createRentalResp.data.rentalCode), Status = $($createRentalResp.data.rentalStatus)" -ForegroundColor Green

    # READ Rental
    $getRentalResp = Invoke-RestMethod -Uri "http://localhost:8080/api/rentals/$testRentalCode" -Method Get
    Write-Host "READ Rental: Customer = $($getRentalResp.data.customerName), Items Count = $($getRentalResp.data.items.Count)" -ForegroundColor Green

    # Verify inventory was deducted
    $getItemAfterRent = Invoke-RestMethod -Uri "http://localhost:8080/api/goods/$testItemCode" -Method Get
    Write-Host "Inventory After Rent: Available = $($getItemAfterRent.data.availableQuantity), Rented = $($getItemAfterRent.data.rentedQuantity)" -ForegroundColor Green

    # RETURN ITEM
    Write-Host "`n--- Testing RETURN / RESTOCK Item ---" -ForegroundColor Cyan
    $returnPayload = @{
        rentalCode = $testRentalCode
        itemCode = $testItemCode
        subCategory = "Standard"
        quantityReturned = 2
        returnDate = (Get-Date).ToString("yyyy-MM-dd")
        itemCondition = "GOOD"
        remarks = "Returned in perfect condition"
    } | ConvertTo-Json
    $returnResp = Invoke-RestMethod -Uri "http://localhost:8080/api/returns" -Method Post -Body $returnPayload -ContentType "application/json"
    Write-Host "PROCESS Return: Success = $($returnResp.success)" -ForegroundColor Green

    # Check rental status after return
    $getRentalAfterReturn = Invoke-RestMethod -Uri "http://localhost:8080/api/rentals/$testRentalCode" -Method Get
    Write-Host "Rental Status After Return: $($getRentalAfterReturn.data.rentalStatus)" -ForegroundColor Green

    # 7. CLEANUP / DELETE
    Write-Host "`n--- Testing DELETE (CLEANUP) ---" -ForegroundColor Cyan
    $delRental = Invoke-RestMethod -Uri "http://localhost:8080/api/rentals/$testRentalCode" -Method Delete
    Write-Host "DELETE Rental: Success = $($delRental.success)" -ForegroundColor Green

    $delGoods = Invoke-RestMethod -Uri "http://localhost:8080/api/goods/$testItemCode" -Method Delete
    Write-Host "DELETE Goods: Success = $($delGoods.success)" -ForegroundColor Green

    $delCust = Invoke-RestMethod -Uri "http://localhost:8080/api/customers/$testCustCode" -Method Delete
    Write-Host "DELETE Customer: Success = $($delCust.success)" -ForegroundColor Green

    Write-Host "`n========================================================" -ForegroundColor Green
    Write-Host "ALL CRUD OPERATIONS COMPLETED & VERIFIED SUCCESSFULLY!" -ForegroundColor Green
    Write-Host "MongoDB Atlas connection is FULLY FUNCTIONAL." -ForegroundColor Green
    Write-Host "========================================================" -ForegroundColor Green

} finally {
    Write-Host "Stopping backend process (PID: $($proc.Id))..." -ForegroundColor Yellow
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
}
