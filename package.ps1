# Packages DeSocial into ready-to-upload Chrome and Firefox MV3 zip files in dist/
# Uses forward-slash ZIP entry paths required by Android, Firefox AMO, and Chrome Web Store.
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = $PSScriptRoot
$dist = Join-Path $root 'dist'
$files = @(
  'autoplay.js',
  'background.js',
  'clean-thumbnails.js',
  'content.js',
  'inject.js',
  'options.css',
  'options.html',
  'options.js',
  'scoring-config.js',
  'search-row.js',
  'LICENSE',
  'THIRD_PARTY_LICENSES.md'
)
$dirs = @('css', 'icons')

function Build-Package {
  param(
    [string]$TargetName,
    [string]$ManifestFile
  )

  $zipPath = Join-Path $dist "desocial-$TargetName.zip"
  if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

  $zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
  try {
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
      $zip,
      (Join-Path $root $ManifestFile),
      'manifest.json',
      [System.IO.Compression.CompressionLevel]::Optimal
    ) | Out-Null

    foreach ($f in $files) {
      $src = Join-Path $root $f
      if (Test-Path $src) {
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
          $zip,
          $src,
          $f,
          [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
      }
    }

    foreach ($d in $dirs) {
      $dirPath = Join-Path $root $d
      if (Test-Path $dirPath) {
        Get-ChildItem -Path $dirPath -Recurse -File | ForEach-Object {
          $rel = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
          [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zip,
            $_.FullName,
            $rel,
            [System.IO.Compression.CompressionLevel]::Optimal
          ) | Out-Null
        }
      }
    }
  } finally {
    $zip.Dispose()
  }

  Write-Host "Built: $zipPath"
}

New-Item -ItemType Directory -Path $dist -Force | Out-Null
Build-Package -TargetName 'chrome' -ManifestFile 'manifest.json'
Build-Package -TargetName 'firefox' -ManifestFile 'manifest.firefox.json'
