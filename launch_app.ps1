$ErrorActionPreference = "SilentlyContinue"
$projectDir = $PSScriptRoot
$port = 5273
$url = "http://127.0.0.1:5273/"

# Ensure node is on PATH
$nodePath = "$env:LOCALAPPDATA\Programs\nodejs"
if (Test-Path "$nodePath\node.exe") {
    $env:PATH = "$nodePath;$env:PATH"
}
if (-not ($env:PATH -like "*nodejs*")) {
    $env:PATH += ";C:\Program Files\nodejs;C:\Program Files (x86)\nodejs"
}

Set-Location $projectDir

# Start the static server only if not already running
$conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if (-not $conn) {
    $nodeExe = if (Test-Path "$nodePath\node.exe") { "$nodePath\node.exe" } else { "node.exe" }
    $serveScript = Join-Path $projectDir "serve_dist.cjs"
    $cmd = "`"$nodeExe`" `"$serveScript`""
    $null = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmd; CurrentDirectory = $projectDir }

    for ($i = 0; $i -lt 50; $i++) {
        Start-Sleep -Milliseconds 200
        $check = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        if ($check) { break }
    }
    Start-Sleep -Milliseconds 300
}

# Open as standalone desktop app window (Chrome App Mode)
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
if (Test-Path $chrome) {
    $appProfile = "$env:LOCALAPPDATA\DivyaJyoti2050\ChromeAppProfile"
    Start-Process -FilePath $chrome -ArgumentList @(
        "--app=$url",
        "--user-data-dir=$appProfile",
        "--window-size=1280,860",
        "--no-first-run",
        "--no-default-browser-check"
    )
} else {
    $edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
    if (Test-Path $edge) {
        $appProfile = "$env:LOCALAPPDATA\DivyaJyoti2050\EdgeAppProfile"
        Start-Process -FilePath $edge -ArgumentList @(
            "--app=$url",
            "--user-data-dir=$appProfile",
            "--window-size=1280,860",
            "--no-first-run",
            "--no-default-browser-check"
        )
    } else {
        Start-Process $url
    }
}
