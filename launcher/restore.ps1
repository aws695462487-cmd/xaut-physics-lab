function Get-WebViewArchiveHash($path) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        $bytes = [System.IO.File]::ReadAllBytes($path)
        return [System.BitConverter]::ToString($sha.ComputeHash($bytes)).Replace('-','')
    } finally { $sha.Dispose() }
}
# Extract only the five redistributable files from the pinned NuGet package.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$dest = Join-Path $root 'desktop'
$stage = Join-Path $root 'work/webview2'
$version = '1.0.3537.50'
$expected = '5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA'
[void](New-Item -ItemType Directory -Force -Path $stage,$dest)
$package = Join-Path $stage 'webview2.zip'
if (!(Test-Path -LiteralPath $package) -or (Get-WebViewArchiveHash $package) -ne $expected) {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $ProgressPreference = 'SilentlyContinue'
    Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $package
}
if ((Get-WebViewArchiveHash $package) -ne $expected) { throw 'WebView2 package checksum mismatch' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::OpenRead($package)
try {
    foreach ($item in 'lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt','NOTICE.txt') {
        $entry = $archive.GetEntry($item)
        if (!$entry) { throw "Missing WebView2 SDK entry: $item" }
        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry,(Join-Path $dest $entry.Name),$true)
    }
} finally { $archive.Dispose() }

