# 🚀 Quick Start Script
# Bu script projeyi hızlıca başlatır

Write-Host "================================" -ForegroundColor Cyan
Write-Host "Klinik Otomasyon - Quick Start" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# MongoDB kontrolü
Write-Host "1. MongoDB kontrol ediliyor..." -ForegroundColor Yellow
$mongoRunning = $false

try {
    $mongoProcess = Get-Process mongod -ErrorAction SilentlyContinue
    if ($mongoProcess) {
        Write-Host "   ✅ MongoDB çalışıyor" -ForegroundColor Green
        $mongoRunning = $true
    }
} catch {
    Write-Host "   ❌ MongoDB çalışmıyor" -ForegroundColor Red
}

if (-not $mongoRunning) {
    Write-Host ""
    Write-Host "   MongoDB kurulu değil veya çalışmıyor!" -ForegroundColor Red
    Write-Host "   Lütfen MongoDB'yi yükleyin:" -ForegroundColor Yellow
    Write-Host "   https://www.mongodb.com/try/download/community" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "   Veya MongoDB Atlas (cloud) kullanın:" -ForegroundColor Yellow
    Write-Host "   https://www.mongodb.com/cloud/atlas" -ForegroundColor Cyan
    Write-Host ""
    
    $continue = Read-Host "   MongoDB olmadan devam etmek istiyor musunuz? (E/H)"
    if ($continue -ne "E" -and $continue -ne "e") {
        exit
    }
}

Write-Host ""
Write-Host "2. Backend başlatılıyor..." -ForegroundColor Yellow

# Backend'i yeni bir terminal'de başlat
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\klinik-otomasyon\backend; Write-Host 'Backend Server' -ForegroundColor Green; node src/server.js"

Start-Sleep -Seconds 2

Write-Host "   ✅ Backend başlatıldı (Port 5000)" -ForegroundColor Green
Write-Host ""

# Test kullanıcıları oluştur
if ($mongoRunning) {
    Write-Host "3. Test kullanıcıları oluşturuluyor..." -ForegroundColor Yellow
    
    Push-Location C:\klinik-otomasyon\backend
    node seed.js
    Pop-Location
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✅ Test kullanıcıları oluşturuldu" -ForegroundColor Green
    } else {
        Write-Host "   ⚠️  Test kullanıcıları oluşturulamadı" -ForegroundColor Yellow
    }
} else {
    Write-Host "3. Test kullanıcıları atlanıyor (MongoDB yok)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "4. Frontend başlatılıyor..." -ForegroundColor Yellow

# Frontend'i yeni bir terminal'de başlat
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd C:\klinik-otomasyon\frontend; Write-Host 'Frontend App' -ForegroundColor Green; `$env:PORT=3001; npm start"

Start-Sleep -Seconds 2

Write-Host "   ✅ Frontend başlatıldı (Port 3001)" -ForegroundColor Green
Write-Host ""

Write-Host "================================" -ForegroundColor Cyan
Write-Host "✅ Sistem Hazır!" -ForegroundColor Green
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "📍 Erişim Bilgileri:" -ForegroundColor Yellow
Write-Host "   Frontend: http://localhost:3001" -ForegroundColor Cyan
Write-Host "   Backend:  http://localhost:5000" -ForegroundColor Cyan
Write-Host ""

if ($mongoRunning) {
    Write-Host "🔐 Test Kullanıcıları:" -ForegroundColor Yellow
    Write-Host "   Yönetici:  admin@klinik.com     / admin123" -ForegroundColor White
    Write-Host "   Sekreter:  sekreter@klinik.com  / sekreter123" -ForegroundColor White
    Write-Host "   Psikolog:  psikolog@klinik.com  / psikolog123" -ForegroundColor White
    Write-Host ""
}

Write-Host "💡 Tarayıcınız otomatik açılmazsa:" -ForegroundColor Yellow
Write-Host "   http://localhost:3001 adresine gidin" -ForegroundColor Cyan
Write-Host ""
Write-Host "🛑 Durdurmak için terminal pencerelerini kapatın" -ForegroundColor Yellow
Write-Host ""

# Tarayıcıyı aç
Start-Sleep -Seconds 5
Start-Process "http://localhost:3001"
