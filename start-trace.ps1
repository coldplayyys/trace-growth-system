$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8793
$taskName = "Trace Public Server"

Set-Location $root
$task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($task) {
    if ($task.State -eq "Disabled") {
        Enable-ScheduledTask -TaskName $taskName | Out-Null
    }
    Start-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 500
}
$listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue

if (-not $listener) {
    $embeddedPython = Join-Path $root "runtime\python.exe"
    if (Test-Path -LiteralPath $embeddedPython) {
        $pythonSource = $embeddedPython
    } else {
        $python = Get-Command python.exe -ErrorAction SilentlyContinue
        if (-not $python) {
            Write-Error "Python is not installed or not available in PATH."
            exit 1
        }
        $pythonSource = $python.Source
    }

    Start-Process `
        -FilePath $pythonSource `
        -ArgumentList @("server.py", "--host", "0.0.0.0", "--port", $port) `
        -WorkingDirectory $root `
        -WindowStyle Hidden

    $ready = $false
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        Start-Sleep -Milliseconds 250
        try {
            $response = Invoke-WebRequest -UseBasicParsing "http://127.0.0.1:$port/api/health" -TimeoutSec 1
            if ($response.StatusCode -eq 200) {
                $ready = $true
                break
            }
        } catch {
        }
    }

    if (-not $ready) {
        Write-Error "TRACE server did not become ready."
        exit 1
    }
}

Start-Process "http://127.0.0.1:$port/"
