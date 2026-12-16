; Installateur Windows de « Toolbox données » (NSIS 3, compilable sous Windows ou Linux : makensis).
; Installation par utilisateur, sans droits administrateur, dans %LOCALAPPDATA%\Programs.
; Usage : makensis -DVERSION=1.3.0 -DSOURCE=..\dist\win-unpacked -DSORTIE=..\dist\Toolbox-donnees-Setup-1.3.0.exe installateur.nsi
Unicode true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "FileFunc.nsh"

!ifndef VERSION
  !define VERSION "1.3.0"
!endif
!ifndef SOURCE
  !define SOURCE "..\dist\win-unpacked"
!endif
!ifndef SORTIE
  !define SORTIE "..\dist\Toolbox-donnees-Setup-${VERSION}.exe"
!endif
!define NOM "Toolbox données"
!define EXE "Toolbox-donnees.exe"
!define CLE_DESINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\ToolboxDonnees"
!define PROGID_ONTO "ToolboxDonnees.Ontologie"
!define PROGID_CAT "ToolboxDonnees.Catalogue"

Name "${NOM}"
OutFile "${SORTIE}"
InstallDir "$LOCALAPPDATA\Programs\Toolbox donnees"
InstallDirRegKey HKCU "${CLE_DESINST}" "InstallLocation"
RequestExecutionLevel user
BrandingText "olivier-bouchez.com"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1036 "ProductName" "${NOM}"
VIAddVersionKey /LANG=1036 "FileDescription" "Installateur de ${NOM}"
VIAddVersionKey /LANG=1036 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1036 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1036 "CompanyName" "olivier-bouchez.com"
VIAddVersionKey /LANG=1036 "LegalCopyright" "olivier-bouchez.com"

!define MUI_ICON "icone.ico"
!define MUI_UNICON "icone.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Dutch"
!insertmacro MUI_LANGUAGE "English"

Section "Application (obligatoire)" SecApp
  SectionIn RO
  ; fermer une version ouverte avant de remplacer les fichiers
  nsExec::Exec 'taskkill /F /IM "${EXE}"'
  Sleep 500
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  File /r "${SOURCE}\*.*"
  File "/oname=icone.ico" "icone.ico"
  WriteUninstaller "$INSTDIR\Desinstaller.exe"
  CreateShortCut "$SMPROGRAMS\${NOM}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0

  ; « Ouvrir avec » : TTL/OWL/RDF/NT/TriG/N3 et CSV ; .owl et .rdf ne sont jamais pris par défaut (Protégé)
  WriteRegStr HKCU "Software\Classes\${PROGID_ONTO}" "" "Ontologie RDF"
  WriteRegStr HKCU "Software\Classes\${PROGID_ONTO}\DefaultIcon" "" "$INSTDIR\icone.ico"
  WriteRegStr HKCU "Software\Classes\${PROGID_ONTO}\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKCU "Software\Classes\${PROGID_CAT}" "" "Catalogue CSV"
  WriteRegStr HKCU "Software\Classes\${PROGID_CAT}\DefaultIcon" "" "$INSTDIR\icone.ico"
  WriteRegStr HKCU "Software\Classes\${PROGID_CAT}\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKCU "Software\Classes\.ttl\OpenWithProgids" "${PROGID_ONTO}" ""
  WriteRegStr HKCU "Software\Classes\.nt\OpenWithProgids" "${PROGID_ONTO}" ""
  WriteRegStr HKCU "Software\Classes\.trig\OpenWithProgids" "${PROGID_ONTO}" ""
  WriteRegStr HKCU "Software\Classes\.n3\OpenWithProgids" "${PROGID_ONTO}" ""
  WriteRegStr HKCU "Software\Classes\.owl\OpenWithProgids" "${PROGID_ONTO}" ""
  WriteRegStr HKCU "Software\Classes\.rdf\OpenWithProgids" "${PROGID_ONTO}" ""
  WriteRegStr HKCU "Software\Classes\.csv\OpenWithProgids" "${PROGID_CAT}" ""
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}" "FriendlyAppName" "${NOM}"
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}\shell\open\command" "" '"$INSTDIR\${EXE}" "%1"'
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}\SupportedTypes" ".ttl" ""
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}\SupportedTypes" ".nt" ""
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}\SupportedTypes" ".trig" ""
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}\SupportedTypes" ".n3" ""
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}\SupportedTypes" ".owl" ""
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}\SupportedTypes" ".rdf" ""
  WriteRegStr HKCU "Software\Classes\Applications\${EXE}\SupportedTypes" ".csv" ""

  ; Programmes et fonctionnalités
  WriteRegStr HKCU "${CLE_DESINST}" "DisplayName" "${NOM}"
  WriteRegStr HKCU "${CLE_DESINST}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${CLE_DESINST}" "Publisher" "olivier-bouchez.com"
  WriteRegStr HKCU "${CLE_DESINST}" "DisplayIcon" "$INSTDIR\icone.ico"
  WriteRegStr HKCU "${CLE_DESINST}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${CLE_DESINST}" "UninstallString" '"$INSTDIR\Desinstaller.exe"'
  WriteRegDWORD HKCU "${CLE_DESINST}" "NoModify" 1
  WriteRegDWORD HKCU "${CLE_DESINST}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${CLE_DESINST}" "EstimatedSize" $0
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

Section "Raccourci sur le Bureau" SecBureau
  CreateShortCut "$DESKTOP\${NOM}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
SectionEnd

Section /o "Ouvrir les fichiers .ttl par double-clic" SecDefaut
  WriteRegStr HKCU "Software\Classes\.ttl" "" "${PROGID_ONTO}"
  WriteRegStr HKCU "Software\Classes\.nt" "" "${PROGID_ONTO}"
  WriteRegStr HKCU "Software\Classes\.trig" "" "${PROGID_ONTO}"
  WriteRegStr HKCU "Software\Classes\.n3" "" "${PROGID_ONTO}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM "${EXE}"'
  Sleep 500
  Delete "$SMPROGRAMS\${NOM}.lnk"
  Delete "$DESKTOP\${NOM}.lnk"
  DeleteRegKey HKCU "Software\Classes\${PROGID_ONTO}"
  DeleteRegKey HKCU "Software\Classes\${PROGID_CAT}"
  DeleteRegKey HKCU "Software\Classes\Applications\${EXE}"
  DeleteRegValue HKCU "Software\Classes\.ttl\OpenWithProgids" "${PROGID_ONTO}"
  DeleteRegValue HKCU "Software\Classes\.nt\OpenWithProgids" "${PROGID_ONTO}"
  DeleteRegValue HKCU "Software\Classes\.trig\OpenWithProgids" "${PROGID_ONTO}"
  DeleteRegValue HKCU "Software\Classes\.n3\OpenWithProgids" "${PROGID_ONTO}"
  DeleteRegValue HKCU "Software\Classes\.owl\OpenWithProgids" "${PROGID_ONTO}"
  DeleteRegValue HKCU "Software\Classes\.rdf\OpenWithProgids" "${PROGID_ONTO}"
  DeleteRegValue HKCU "Software\Classes\.csv\OpenWithProgids" "${PROGID_CAT}"
  ReadRegStr $0 HKCU "Software\Classes\.ttl" ""
  StrCmp $0 "${PROGID_ONTO}" 0 +5
    DeleteRegValue HKCU "Software\Classes\.ttl" ""
    DeleteRegValue HKCU "Software\Classes\.nt" ""
    DeleteRegValue HKCU "Software\Classes\.trig" ""
    DeleteRegValue HKCU "Software\Classes\.n3" ""
  DeleteRegKey HKCU "${CLE_DESINST}"
  RMDir /r "$INSTDIR"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

LangString DESC_App ${LANG_FRENCH} "Fichiers de l'application et raccourci dans le menu Démarrer."
LangString DESC_App ${LANG_DUTCH} "Programmabestanden en snelkoppeling in het menu Start."
LangString DESC_App ${LANG_ENGLISH} "Application files and Start menu shortcut."
LangString DESC_Bureau ${LANG_FRENCH} "Ajoute une icône sur le Bureau."
LangString DESC_Bureau ${LANG_DUTCH} "Voegt een pictogram toe op het bureaublad."
LangString DESC_Bureau ${LANG_ENGLISH} "Adds a desktop icon."
LangString DESC_Defaut ${LANG_FRENCH} "Associe .ttl, .nt, .trig et .n3 à l'application. Les CSV restent ouverts par Excel ; l'application apparaît dans « Ouvrir avec »."
LangString DESC_Defaut ${LANG_DUTCH} "Koppelt .ttl, .nt, .trig en .n3 aan de toepassing. CSV-bestanden blijven bij Excel; de toepassing staat in « Openen met »."
LangString DESC_Defaut ${LANG_ENGLISH} "Associates .ttl, .nt, .trig and .n3 with the app. CSV files stay with Excel; the app appears in « Open with »."
!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecApp} $(DESC_App)
  !insertmacro MUI_DESCRIPTION_TEXT ${SecBureau} $(DESC_Bureau)
  !insertmacro MUI_DESCRIPTION_TEXT ${SecDefaut} $(DESC_Defaut)
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Function .onInit
  !insertmacro MUI_LANGDLL_DISPLAY
FunctionEnd
