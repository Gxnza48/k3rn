; Instalador por usuario: no pide permisos de administrador.
Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"
Var YA
!define CLAVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\K3rn"
Name "K3rn"
OutFile "..\web\descargas\K3rn-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\K3rn"
RequestExecutionLevel user
; El 24/12/2026 Defender borro la primera descarga como Trojan:Win32/Wacatac.H!ml. Era un falso positivo por la
; combinacion de compresion solida, nsExec (ejecucion oculta) y System::Call. No volver a meterlos: cuestan 80 KB.
SetCompressor zlib
ManifestDPIAware true
VIProductVersion "1.5.1.0"
VIAddVersionKey "ProductName" "K3rn"
VIAddVersionKey "FileDescription" "Instalador de K3rn"
VIAddVersionKey "FileVersion" "1.5.1"
VIAddVersionKey "LegalCopyright" "K3rn"
!define MUI_ICON "instalador.ico"
!define MUI_UNICON "instalador.ico"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
Section
  ; Si ya estaba instalado, se le pide que cierre para poder reemplazar los archivos.
  StrCpy $YA 0
  IfFileExists "$INSTDIR\K3rn.exe" 0 copiar
    StrCpy $YA 1
    ExecWait '"$INSTDIR\K3rn.exe" --cerrar'
    ; Se espera a que Windows suelte el .exe (hasta 15 s): en modo silencioso NSIS saltea los archivos en uso y quedaba mezclado.
    StrCpy $1 0
  esperar:
    Sleep 500
    ClearErrors
    FileOpen $0 "$INSTDIR\K3rn.exe" a
    IfErrors 0 libre
    IntOp $1 $1 + 1
    IntCmp $1 30 0 esperar
    Abort "K3rn sigue abierto. Ciérralo y prueba de nuevo."
  libre:
    FileClose $0
  copiar:
  SetOutPath "$INSTDIR"
  File "..\build\K3rn.exe" "..\build\Microsoft.Web.WebView2.Core.dll" "..\build\WebView2Loader.dll"
  ; El protector es el mismo programa con otro nombre: se copia aca en vez de venir dos veces en la descarga.
  CopyFiles /SILENT "$INSTDIR\K3rn.exe" "$INSTDIR\K3rn.scr"
  RMDir /r "$INSTDIR\ui"
  SetOutPath "$INSTDIR\ui"
  File /r "..\build\ui\*.*"
  SetOutPath "$INSTDIR"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortCut "$SMPROGRAMS\K3rn.lnk" "$INSTDIR\K3rn.exe"
  ; Solo la primera vez: al actualizar se respeta a quien apago el inicio automatico.
  IntCmp $YA 1 +2
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "K3rn" '"$INSTDIR\K3rn.exe" --inicio'
  WriteRegStr HKCU "Software\Classes\k3rn" "" "URL:K3rn"
  WriteRegStr HKCU "Software\Classes\k3rn" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\k3rn\shell\open\command" "" '"$INSTDIR\K3rn.exe" "%1"'
  WriteRegStr HKCU "Software\Classes\.k3rn" "" "K3rn.Fondo"
  WriteRegStr HKCU "Software\Classes\K3rn.Fondo" "" "Fondo de K3rn"
  WriteRegStr HKCU "Software\Classes\K3rn.Fondo\DefaultIcon" "" "$INSTDIR\K3rn.exe,0"
  WriteRegStr HKCU "Software\Classes\K3rn.Fondo\shell\open\command" "" '"$INSTDIR\K3rn.exe" "%1"'
  WriteRegStr HKCU "${CLAVE}" "DisplayName" "K3rn"
  WriteRegStr HKCU "${CLAVE}" "DisplayVersion" "1.5.1"
  WriteRegStr HKCU "${CLAVE}" "Publisher" "K3rn"
  WriteRegStr HKCU "${CLAVE}" "DisplayIcon" "$INSTDIR\K3rn.exe"
  WriteRegStr HKCU "${CLAVE}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegStr HKCU "${CLAVE}" "QuietUninstallString" '"$INSTDIR\Desinstalar.exe" /S'
  WriteRegDWORD HKCU "${CLAVE}" "EstimatedSize" 1700
  WriteRegDWORD HKCU "${CLAVE}" "NoModify" 1
  WriteRegDWORD HKCU "${CLAVE}" "NoRepair" 1
SectionEnd
Function .onInstSuccess
  ; El boton Actualizar corre esto en silencio con /ABRIR para volver a mostrar la app.
  IfSilent 0 abrir
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/ABRIR" $1
  IfErrors fin
  abrir:
  Exec '"$INSTDIR\K3rn.exe"'
  fin:
FunctionEnd
Section "Uninstall"
  ; Cierra la app, devuelve el protector de pantalla que habia y saca el inicio automatico.
  ExecWait '"$INSTDIR\K3rn.exe" --desinstalar'
  Sleep 1800
  Delete "$INSTDIR\K3rn.exe"
  Delete "$INSTDIR\K3rn.scr"
  Delete "$INSTDIR\*.dll"
  RMDir /r "$INSTDIR\ui"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\K3rn.lnk"
  RMDir /r "$LOCALAPPDATA\K3rn"
  DeleteRegKey HKCU "Software\Classes\k3rn"
  DeleteRegKey HKCU "Software\Classes\.k3rn"
  DeleteRegKey HKCU "Software\Classes\K3rn.Fondo"
  DeleteRegKey HKCU "${CLAVE}"
SectionEnd
