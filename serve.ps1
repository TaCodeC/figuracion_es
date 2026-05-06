param(
  [int]$Port = 4173,
  [string]$Root = $PSScriptRoot
)

$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$listener.Start()

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css" = "text/css; charset=utf-8"
  ".js" = "text/javascript; charset=utf-8"
  ".svg" = "image/svg+xml; charset=utf-8"
  ".png" = "image/png"
  ".jpg" = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".wasm" = "application/wasm"
  ".data" = "application/octet-stream"
  ".json" = "application/json; charset=utf-8"
}

function Resolve-StaticPath {
  param([string]$UrlPath)

  $decoded = [System.Uri]::UnescapeDataString($UrlPath.TrimStart("/"))
  if ([string]::IsNullOrWhiteSpace($decoded)) {
    $decoded = "index.html"
  }

  $candidate = [System.IO.Path]::GetFullPath((Join-Path $Root $decoded))
  $rootPath = [System.IO.Path]::GetFullPath($Root)

  if (-not $candidate.StartsWith($rootPath, [System.StringComparison]::OrdinalIgnoreCase)) {
    return $null
  }

  if ([System.IO.Directory]::Exists($candidate)) {
    $candidate = Join-Path $candidate "index.html"
  }

  return $candidate
}

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response
    $filePath = Resolve-StaticPath $request.Url.AbsolutePath

    if ($null -eq $filePath -or -not [System.IO.File]::Exists($filePath)) {
      $response.StatusCode = 404
      $buffer = [System.Text.Encoding]::UTF8.GetBytes("Not found")
      $response.OutputStream.Write($buffer, 0, $buffer.Length)
      $response.Close()
      continue
    }

    $encoding = $null
    $typePath = $filePath

    if ($filePath.EndsWith(".gz", [System.StringComparison]::OrdinalIgnoreCase)) {
      $encoding = "gzip"
      $typePath = [System.IO.Path]::GetFileNameWithoutExtension($filePath)
    } elseif ($filePath.EndsWith(".br", [System.StringComparison]::OrdinalIgnoreCase)) {
      $encoding = "br"
      $typePath = [System.IO.Path]::GetFileNameWithoutExtension($filePath)
    }

    $extension = [System.IO.Path]::GetExtension($typePath).ToLowerInvariant()
    $response.ContentType = $mimeTypes[$extension]
    if ([string]::IsNullOrEmpty($response.ContentType)) {
      $response.ContentType = "application/octet-stream"
    }
    if ($encoding) {
      $response.AddHeader("Content-Encoding", $encoding)
    }

    $bytes = [System.IO.File]::ReadAllBytes($filePath)
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
    $response.Close()
  }
} finally {
  $listener.Stop()
}
