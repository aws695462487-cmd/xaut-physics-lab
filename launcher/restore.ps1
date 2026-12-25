# Restore the runtime loader from the official NuGet package. build.ps1 verifies each DLL.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$dest = Join-Path $root 'desktop'
$stage = Join-Path $root 'work/webview2'
$version = '1.0.3537.50'
[void](New-Item -ItemType Directory -Force -Path $stage,$dest)
$package = Join-Path $stage 'webview2.zip'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $package
Expand-Archive -LiteralPath $package -DestinationPath $stage -Force
foreach($item in 'lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt','NOTICE.txt') {
    Copy-Item -LiteralPath (Join-Path $stage $item) -Destination $dest -Force
}
