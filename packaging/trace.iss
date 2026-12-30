#define MyAppName "Trace"
#define MyAppPublisher "Trace Growth System"
#define MyAppURL "https://github.com/coldplayyys/trace-growth-system"
#define RepoRoot ".."

#ifndef AppVersion
  #define AppVersion "0.1.0"
#endif

[Setup]
AppId={{8F8A1E82-0F1C-4D37-815F-6292F79359D9}
AppName={#MyAppName}
AppVersion={#AppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}/issues
DefaultDirName={localappdata}\Programs\Trace
DisableProgramGroupPage=yes
LicenseFile={#RepoRoot}\LICENSE
OutputDir={#RepoRoot}\dist
OutputBaseFilename=Trace-Setup-{#AppVersion}-windows-x64
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
SetupIconFile={#RepoRoot}\trace.ico
PrivilegesRequired=lowest
ArchitecturesInstallIn64BitMode=x64compatible

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "{#RepoRoot}\index.html"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\styles.css"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\app.js"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\server.py"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\favicon.svg"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\manifest.json"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\apple-touch-icon.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\icon-192.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\icon-512.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\icon-maskable-512.png"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\trace.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\LICENSE"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\README.md"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\start-trace.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\stop-trace.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\trace-watchdog.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\install-trace-task.ps1"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#RepoRoot}\runtime\*"; DestDir: "{app}\runtime"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\Trace"; Filename: "{{sys}}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ""{app}\start-trace.ps1"""; WorkingDir: "{app}"; IconFilename: "{app}\trace.ico"; Comment: "Start the local Trace server"
Name: "{autodesktop}\Trace"; Filename: "{{sys}}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ""{app}\start-trace.ps1"""; WorkingDir: "{app}"; IconFilename: "{app}\trace.ico"; Comment: "Start the local Trace server"; Tasks: desktopicon
Name: "{autoprograms}\Trace (Stop Local Server)"; Filename: "{{sys}}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ""{app}\stop-trace.ps1"""; WorkingDir: "{app}"; IconFilename: "{app}\trace.ico"; Comment: "Stop the local Trace server"

[Run]
Filename: "powershell.exe"; \
  Parameters: "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ""{app}\start-trace.ps1"""; \
  WorkingDir: "{app}"; Description: "{cm:LaunchProgram,Trace}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "powershell.exe"; Parameters: "-NoProfile -ExecutionPolicy Bypass -File ""{app}\stop-trace.ps1"""; WorkingDir: "{app}"; RunOnceId: "StopTrace"; Flags: runhidden

[UninstallDelete]
Type: filesandordirs; Name: "{app}\runtime"
Type: files; Name: "{app}\data.json"
Type: files; Name: "{app}\data.json.tmp"
