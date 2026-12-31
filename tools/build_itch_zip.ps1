param(
  [string]$OutZip = ""
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($OutZip)) {
  $OutDir = Join-Path $ProjectRoot "dist"
  if (-not (Test-Path $OutDir)) { New-Item -ItemType Directory -Path $OutDir | Out-Null }
  $OutZip = Join-Path $OutDir "undelivered2232_itch.zip"
}

if (Test-Path $OutZip) {
  Remove-Item -Path $OutZip -Force
}

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$filesToPack = New-Object System.Collections.Generic.List[string]

# 1. ルートの必要HTML
foreach ($f in @("index.html", "glossary.html", "affixes.html")) {
  $p = Join-Path $ProjectRoot $f
  if (Test-Path $p) { $filesToPack.Add($p) }
}

# 2. src/*.js と src/data/*（src/editor/ は開発用なので除外）
$srcDir = Join-Path $ProjectRoot "src"
Get-ChildItem -Path $srcDir -File -Filter "*.js" | ForEach-Object { $filesToPack.Add($_.FullName) }
$dataDir = Join-Path $srcDir "data"
if (Test-Path $dataDir) {
  Get-ChildItem -Path $dataDir -Recurse -File | ForEach-Object { $filesToPack.Add($_.FullName) }
}

# 3. assets/ 配下の実メディアファイル（メモ用 .txt などは除外）
$assetsDir = Join-Path $ProjectRoot "assets"
if (Test-Path $assetsDir) {
  Get-ChildItem -Path $assetsDir -Recurse -File | Where-Object {
    $_.Extension -in @(".ogg", ".mp3", ".wav", ".png", ".jpg", ".jpeg", ".webp", ".svg", ".json")
  } | ForEach-Object { $filesToPack.Add($_.FullName) }
}

$zip = [System.IO.Compression.ZipFile]::Open($OutZip, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($fullPath in $filesToPack) {
    $rel = $fullPath.Substring($ProjectRoot.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $zip,
      $fullPath,
      $rel,
      [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null
  }
} finally {
  $zip.Dispose()
}

$sizeMB = (Get-Item $OutZip).Length / 1MB
Write-Host ("Created: {0}" -f $OutZip)
Write-Host ("Files  : {0} entries" -f $filesToPack.Count)
Write-Host ("Size   : {0:N2} MB" -f $sizeMB)
