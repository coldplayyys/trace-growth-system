$ErrorActionPreference = "SilentlyContinue"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8793

Set-Location $root

while ($true) {
    $listener = Get-NetTCPConnection -LocalPort $port -State Listen
    if (-not $listener) {
        $embeddedPythonW = Join-Path $root "runtime\pythonw.exe"
        if (Test-Path -LiteralPath $embeddedPythonW) {
            $pythonSource = $embeddedPythonW
        } else {
            $python = Get-Command pythonw.exe -ErrorAction SilentlyContinue
            if (-not $python) {
                $python = Get-Command python.exe -ErrorAction SilentlyContinue
            }
            if ($python) {
                $pythonSource = $python.Source
            }
        }
        if ($python) {
            Start-Process `
                -FilePath $pythonSource `
                -ArgumentList @("server.py", "--host", "0.0.0.0", "--port", $port) `
                -WorkingDirectory $root `
                -WindowStyle Hidden
        }
    }
    Start-Sleep -Seconds 30
}
