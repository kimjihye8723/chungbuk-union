$root = "d:\Project-Ing\2606 Chungbuk-Union"
$deployDir = "$root\deploy-package"

if (Test-Path $deployDir) { Remove-Item $deployDir -Recurse -Force }

New-Item -ItemType Directory -Path "$deployDir\frontend" -Force | Out-Null
Copy-Item -Path "$root\dist\*" -Destination "$deployDir\frontend" -Recurse -Force

New-Item -ItemType Directory -Path "$deployDir\server" -Force | Out-Null
Get-ChildItem "$root\server" | Where-Object { $_.Name -ne "node_modules" } | ForEach-Object {
    Copy-Item $_.FullName "$deployDir\server" -Recurse -Force
}

Compress-Archive -Path "$deployDir\*" -DestinationPath "$root\deploy.zip" -Force
Remove-Item $deployDir -Recurse -Force

$f = Get-Item "$root\deploy.zip"
Write-Host "완료: $($f.FullName)"
Write-Host "크기: $([math]::Round($f.Length / 1KB, 1)) KB"
