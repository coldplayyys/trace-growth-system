$ErrorActionPreference = "SilentlyContinue"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8792

Set-Location $root

while ($true) {
    $listener = Get-NetTCPConnection -LocalPort $port -State Listen
    if (-not $listener) {
        $python = Get-Command pythonw.exe
        if (-not $python) {
            $python = Get-Command python.exe
        }
        if ($python) {
            Start-Process `
                -FilePath $python.Source `
                -ArgumentList @("server.py", "--host", "0.0.0.0", "--port", $port) `
                -WorkingDirectory $root `
                -WindowStyle Hidden
        }
    }
    Start-Sleep -Seconds 30
}
