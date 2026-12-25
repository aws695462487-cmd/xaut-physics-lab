$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $root
try {
    if (!(Test-Path 'desktop/WebView2Loader.dll')) { & "$PSScriptRoot/restore.ps1" }
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    $libs = @{
        'Microsoft.Web.WebView2.Core.dll' = 'E6C517412C245C0F0D65FC494D4F7BF883EBA3CFD7023C3F66CC1FE774EC0A22'
        'Microsoft.Web.WebView2.WinForms.dll' = '362EDE7ADC427FF631CD313418D6D331C01EB1F7874A5CA54911130739792145'
        'WebView2Loader.dll' = '2F965E10AED3B356A408978A0E6D74EB86E3E722DD008FA9AD39F68884479E85'
    }
    foreach ($lib in $libs.Keys) {
        $sha = [System.Security.Cryptography.SHA256]::Create()
        try {
            $bytes = [System.IO.File]::ReadAllBytes((Join-Path (Join-Path $root 'desktop') $lib))
            $hex = [System.BitConverter]::ToString($sha.ComputeHash($bytes)).Replace('-','')
        } finally { $sha.Dispose() }
        if ($hex -ne $libs[$lib]) {
           throw "Unexpected WebView2 SDK file: $lib"
        }
    }
    $options = @(
       '/nologo','/codepage:65001','/target:winexe','/optimize+','/platform:x64','/utf8output',
       '/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.Core.dll',
       '/reference:desktop\Microsoft.Web.WebView2.Core.dll','/reference:desktop\Microsoft.Web.WebView2.WinForms.dll',
       '/win32icon:launcher\mark.ico','/win32manifest:launcher\app.manifest',
       '/resource:launcher\view.htm,Home','/resource:使用指南.html,Guide','/resource:static\app.js,Client',
       '/resource:static\style.css,Style','/resource:static\mark.svg,Mark',
       '/out:知衡.exe','launcher\Program.cs','launcher\Resources.cs','launcher\LabWindow.cs','launcher\SelfTest.cs','launcher\CodexCoach.cs','launcher\AssistantMailbox.cs','/resource:assistant.json,AssistantSpec'
    )
    & $compiler @options
    if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
    Copy-Item -LiteralPath 'launcher\app.config' -Destination '知衡.exe.config' -Force
} finally { Pop-Location }
