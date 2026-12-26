# Compila la app y arma el instalador en web/descargas. Usa el compilador que ya trae Windows (C# 5).
$ErrorActionPreference = 'Stop'; $r = Split-Path $PSScriptRoot; $b = "$r\build"; $lib = "$r\app\lib"; $v = '1.0.4443.33'
if (-not (Test-Path "$lib\WebView2Loader.dll")) {
  New-Item -ItemType Directory -Force $lib | Out-Null; $t = Join-Path ([IO.Path]::GetTempPath()) "k3rn-wv2"; New-Item -ItemType Directory -Force $t | Out-Null
  [Net.ServicePointManager]::SecurityProtocol = 'Tls12'; Invoke-WebRequest "https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2/$v" -OutFile "$t\p.zip" -UseBasicParsing; Expand-Archive "$t\p.zip" "$t\p" -Force
  Copy-Item "$t\p\lib\net462\Microsoft.Web.WebView2.Core.dll", "$t\p\runtimes\win-x64\native\WebView2Loader.dll" $lib
}
foreach ($d in 'WebView2Loader.dll', 'Microsoft.Web.WebView2.Core.dll') { if ((Get-AuthenticodeSignature "$lib\$d").Status -ne 'Valid') { throw "$d sin firma valida de Microsoft" } }
if (Test-Path $b) { Remove-Item $b -Recurse -Force }; New-Item -ItemType Directory "$b\ui\css", "$b\ui\js" | Out-Null
Copy-Item "$lib\*.dll" $b; Copy-Item "$r\app\ui\*" "$b\ui" -Recurse; Copy-Item "$r\web\motor" "$b\ui\motor" -Recurse; Copy-Item "$r\web\fuentes" "$b\ui\fuentes" -Recurse; Copy-Item "$r\web\css\base.css", "$r\web\css\panel.css" "$b\ui\css"; Copy-Item "$r\web\js\panel.js", "$r\web\js\corral.js" "$b\ui\js"
node "$r\scripts\datos.mjs" "$b\ui\motor\datos.json"; if ($LASTEXITCODE) { throw 'fallo datos.mjs' }
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/win32manifest:$r\app\app.manifest" "/win32icon:$r\app\k3rn.ico" "/out:$b\K3rn.exe" "/r:$lib\Microsoft.Web.WebView2.Core.dll" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Management.dll /r:System.Web.Extensions.dll "$r\app\K3rn.cs" "$r\app\Motor.cs" "$r\app\Sonido.cs"
if ($LASTEXITCODE) { throw 'no compilo' }; Copy-Item "$b\K3rn.exe" "$b\K3rn.scr"
$n = @("$env:LOCALAPPDATA\tauri\NSIS\makensis.exe", "${env:ProgramFiles(x86)}\NSIS\makensis.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1; if (-not $n) { throw 'falta NSIS' }
Push-Location "$r\app"; & $n /V2 /INPUTCHARSET UTF8 instalador.nsi; $c = $LASTEXITCODE; Pop-Location; if ($c) { throw 'fallo el instalador' }
# Se escanea antes de publicar: si Defender lo marca, el visitante no llega a descargarlo.
$m = Get-ChildItem "$env:ProgramData\Microsoft\Windows Defender\Platform\*\MpCmdRun.exe" -ErrorAction SilentlyContinue | Sort-Object FullName | Select-Object -Last 1 -ExpandProperty FullName; if (-not $m) { $m = "$env:ProgramFiles\Windows Defender\MpCmdRun.exe" }
$s = & $m -Scan -ScanType 3 -File "$r\web\descargas\K3rn-Setup.exe" -DisableRemediation | Out-String; if ($s -notmatch 'found no threats') { throw "Defender no lo dio por limpio: $s" }; 'Defender: limpio'
'{0:N2} MB' -f ((Get-Item "$r\web\descargas\K3rn-Setup.exe").Length / 1MB)
