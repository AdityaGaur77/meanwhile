# Builds the zip to upload to the Chrome Web Store: dist\wait-cards-<version>.zip
# Only the files the extension needs; tests and dev files stay out.
# Not Compress-Archive: on Windows PowerShell 5 it writes "\" in paths, which the store can reject.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).version
New-Item -ItemType Directory -Force dist | Out-Null
$zip = Join-Path $PSScriptRoot "dist\wait-cards-$version.zip"
if (Test-Path $zip) { Remove-Item $zip }
$files = @('manifest.json') + (Get-ChildItem -File *.js, *.html | ForEach-Object Name) + (Get-ChildItem -File icons | ForEach-Object { "icons/$($_.Name)" })
$archive = [IO.Compression.ZipFile]::Open($zip, 'Create')
try {
  foreach ($f in $files) { [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $PSScriptRoot $f), $f, 'Optimal') }
} finally { $archive.Dispose() }
Write-Output "Made $zip ($($files.Count) files)"
