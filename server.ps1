param(
    [int]$StartPort = 8085,
    [switch]$NoOpen
)

$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$ResolvedRoot = [System.IO.Path]::GetFullPath($Root)

$MimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".htm"  = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".mjs"  = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".webp" = "image/webp"
    ".ico"  = "image/x-icon"
    ".wasm" = "application/wasm"
}

$listener = $null
$port = $StartPort

for ($p = $StartPort; $p -lt ($StartPort + 20); $p++) {
    $candidate = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
    try {
        $candidate.Start()
        $listener = $candidate
        $port = $p
        break
    } catch {
        try { $candidate.Stop() } catch {}
    }
}

if (-not $listener) {
    Write-Error "Could not bind a local port between $StartPort and $($StartPort + 19)."
    exit 1
}

$url = "http://127.0.0.1:$port/"
Write-Host ""
Write-Host "  PanelPrep AI Studio running at $url" -ForegroundColor Cyan
Write-Host "  Serving files from: $ResolvedRoot" -ForegroundColor Gray
Write-Host "  Press Ctrl+C to stop." -ForegroundColor Gray
Write-Host ""

if (-not $NoOpen) {
    Start-Process $url
}

function Send-HttpResponse {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$StatusCode,
        [string]$StatusText,
        [string]$ContentType,
        [byte[]]$Body,
        [bool]$SendBody = $true
    )
    $header = "HTTP/1.1 $StatusCode $StatusText`r`n" +
              "Content-Type: $ContentType`r`n" +
              "Content-Length: $($Body.Length)`r`n" +
              "Cache-Control: no-cache`r`n" +
              "Connection: close`r`n`r`n"
    $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
    $Stream.Write($headerBytes, 0, $headerBytes.Length)
    if ($SendBody -and $Body.Length -gt 0) {
        $Stream.Write($Body, 0, $Body.Length)
    }
    $Stream.Flush()
}

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $client.ReceiveTimeout = 5000
            $client.SendTimeout = 5000
            $stream = $client.GetStream()
            $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)

            $requestLine = $reader.ReadLine()
            if ([string]::IsNullOrWhiteSpace($requestLine)) {
                continue
            }

            while ($true) {
                $hdr = $reader.ReadLine()
                if ([string]::IsNullOrEmpty($hdr)) { break }
            }

            $parts = $requestLine.Split(" ")
            $method = if ($parts.Length -ge 1) { $parts[0].ToUpperInvariant() } else { "GET" }
            $rawTarget = if ($parts.Length -ge 2) { $parts[1] } else { "/" }

            $cleanTarget = $rawTarget.Split("?")[0].Split("#")[0]
            $relPath = [System.Uri]::UnescapeDataString($cleanTarget)
            if ($relPath -eq "/" -or [string]::IsNullOrWhiteSpace($relPath)) {
                $relPath = "/index.html"
            }

            if ($method -ne "GET" -and $method -ne "HEAD") {
                $msg = [System.Text.Encoding]::UTF8.GetBytes("405 Method Not Allowed")
                Send-HttpResponse -Stream $stream -StatusCode 405 -StatusText "Method Not Allowed" -ContentType "text/plain; charset=utf-8" -Body $msg
                continue
            }

            $relFs = $relPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
            $fullPath = [System.IO.Path]::GetFullPath((Join-Path $ResolvedRoot $relFs))

            if (-not $fullPath.StartsWith($ResolvedRoot, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -Path $fullPath -PathType Leaf)) {
                $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
                Send-HttpResponse -Stream $stream -StatusCode 404 -StatusText "Not Found" -ContentType "text/plain; charset=utf-8" -Body $msg -SendBody ($method -eq "GET")
                continue
            }

            $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $contentType = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { "application/octet-stream" }
            $fileBytes = [System.IO.File]::ReadAllBytes($fullPath)

            Send-HttpResponse -Stream $stream -StatusCode 200 -StatusText "OK" -ContentType $contentType -Body $fileBytes -SendBody ($method -eq "GET")
        } catch {
            # Ignore client disconnects
        } finally {
            $client.Close()
        }
    }
} finally {
    if ($listener) {
        $listener.Stop()
    }
}
