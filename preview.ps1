# Shows the site on this computer only, at http://localhost:8080
# Right-click this file and choose "Run with PowerShell". Close the window to stop.
param([int]$Port = 8080, [switch]$NoBrowser)

$root = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\') + '\'
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'
  '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.png' = 'image/png'; '.webp' = 'image/webp'
  '.svg' = 'image/svg+xml'; '.pdf' = 'application/pdf'
}
$server = New-Object Net.HttpListener
$server.Prefixes.Add("http://localhost:$Port/")
$server.Start()
Write-Host "Your site is at http://localhost:$Port  (close this window to stop)"
if (-not $NoBrowser) { Start-Process "http://localhost:$Port" }

try {
  while ($server.IsListening) {
    $context = $server.GetContext()
    $response = $context.Response
    try {
      $name = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/')
      if (-not $name) { $name = 'index.html' }
      $file = [IO.Path]::GetFullPath([IO.Path]::Combine($root, $name))
      if ($file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and [IO.File]::Exists($file)) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $type = $types[[IO.Path]::GetExtension($file).ToLower()]
        if (-not $type) { $type = 'application/octet-stream' }
        $response.ContentType = $type
        $response.Headers.Add('Cache-Control', 'no-store')
        $response.ContentLength64 = $bytes.Length
        if ($context.Request.HttpMethod -ne 'HEAD') { $response.OutputStream.Write($bytes, 0, $bytes.Length) }
      } else {
        $response.StatusCode = 404
      }
    } catch {
      Write-Host "Request failed: $_"
    } finally {
      try { $response.Close() } catch {}
    }
  }
} finally {
  $server.Stop()
}
