Unicode true
SetCompressor /SOLID lzma
SetCompressorDictSize 64
!include MUI2.nsh
Name "كاشير تاج"
OutFile "dist/Taj-Cashier-Setup.exe"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Taj"
!define MUI_ICON icon.ico
!define MUI_UNICON icon.ico
!define MUI_FINISHPAGE_RUN "$INSTDIR\Taj.exe"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE Arabic
!define K "Software\Microsoft\Windows\CurrentVersion\Uninstall\TajCashier"
VIProductVersion 1.0.0.0
VIAddVersionKey /LANG=${LANG_ARABIC} ProductName "كاشير تاج"
VIAddVersionKey /LANG=${LANG_ARABIC} FileDescription "تثبيت كاشير تاج"
VIAddVersionKey /LANG=${LANG_ARABIC} FileVersion "1.0.0"
VIAddVersionKey /LANG=${LANG_ARABIC} LegalCopyright "Taj"
Section
  nsExec::Exec 'taskkill /F /IM Taj.exe'
  Pop $0
  Sleep 700
  RMDir /r "$INSTDIR\resources"
  SetOutPath "$INSTDIR"
  File /r "dist/win-unpacked/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$DESKTOP\كاشير تاج.lnk" "$INSTDIR\Taj.exe"
  CreateShortCut "$SMPROGRAMS\كاشير تاج.lnk" "$INSTDIR\Taj.exe"
  WriteRegStr HKCU "${K}" DisplayName "كاشير تاج"
  WriteRegStr HKCU "${K}" DisplayIcon "$INSTDIR\Taj.exe"
  WriteRegStr HKCU "${K}" DisplayVersion "1.0.0"
  WriteRegStr HKCU "${K}" UninstallString '"$INSTDIR\Uninstall.exe"'
  IfSilent 0 +2
  Exec '"$INSTDIR\Taj.exe"'
SectionEnd
Section Uninstall
  nsExec::Exec 'taskkill /F /IM Taj.exe'
  Pop $0
  Delete "$DESKTOP\كاشير تاج.lnk"
  Delete "$SMPROGRAMS\كاشير تاج.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${K}"
SectionEnd
