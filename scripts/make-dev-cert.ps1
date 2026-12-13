# Makes .certs/dev.pfx, a self-signed certificate for the https dev server (npm run dev:https).
# Only for testing on the home Wi-Fi: it is not installed or trusted anywhere and not committed.
$ErrorActionPreference = 'Stop'
$dir = Join-Path (Split-Path $PSScriptRoot -Parent) '.certs'
$file = Join-Path $dir 'dev.pfx'
if ((Test-Path $file) -and ((Get-Item $file).LastWriteTime -gt (Get-Date).AddDays(-300))) { exit 0 }
New-Item -ItemType Directory -Force $dir | Out-Null

$rsa = [System.Security.Cryptography.RSA]::Create(2048)
$req = New-Object System.Security.Cryptography.X509Certificates.CertificateRequest(
  'CN=DivyaJyoti dev', $rsa,
  [System.Security.Cryptography.HashAlgorithmName]::SHA256,
  [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
$san = New-Object System.Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder
$san.AddDnsName('localhost')
Get-NetIPAddress -AddressFamily IPv4 | ForEach-Object { $san.AddIpAddress([System.Net.IPAddress]::Parse($_.IPAddress)) }
$req.CertificateExtensions.Add($san.Build())
$cert = $req.CreateSelfSigned([DateTimeOffset]::Now.AddDays(-1), [DateTimeOffset]::Now.AddDays(365))
[System.IO.File]::WriteAllBytes($file, $cert.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Pfx, 'dev'))
