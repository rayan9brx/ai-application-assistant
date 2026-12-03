# Generates the PNG app icons from the mark in public/favicon.svg (favicon.svg and favicon.ico
# are kept as delivered). With -OgImage it also redraws the social share image og-image.png.
# Run from the repository root after changing the logo:
#   powershell -ExecutionPolicy Bypass -File frontend/scripts/generate-brand-assets.ps1 [-OgImage]
# Uses only System.Drawing (built into Windows), so nothing needs to be installed.
# The colours below match public/favicon.svg.
param([switch]$OgImage)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$public = Join-Path $PSScriptRoot '..\public' | Resolve-Path

function New-RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

function Set-Quality($g) {
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
}

# favicon.svg at $size px: viewBox -12.5 -5.5 544 544, a #1C1B19 tile with corner radius 124
# and the white mark. $square fills the whole tile (for iOS, which rounds icons itself).
function New-Icon([int]$size, [bool]$square) {
  $icon = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($icon)
  Set-Quality $g
  $scale = $size / 544
  $g.ScaleTransform($scale, $scale)
  $g.TranslateTransform(12.5, 5.5)
  $tile = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#1C1B19'))
  if ($square) { $g.FillRectangle($tile, -12.5, -5.5, 544, 544) }
  else { $g.FillPath($tile, (New-RoundedPath -12.5 -5.5 544 544 124)) }
  $white = [System.Drawing.Color]::White
  $g.FillEllipse((New-Object System.Drawing.SolidBrush $white), 118 - 46, 372 - 46, 92, 92)
  $pen = New-Object System.Drawing.Pen $white, 74
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $g.DrawLines($pen, [System.Drawing.PointF[]]@((New-Object System.Drawing.PointF 186, 152), (New-Object System.Drawing.PointF 270, 352), (New-Object System.Drawing.PointF 364, 248)))
  $g.DrawLine($pen, 322, 152, 410, 352)
  $g.Dispose()
  return $icon
}

function Save-Png($bitmap, [string]$name) {
  $file = Join-Path $public $name
  $bitmap.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
  Write-Host "  $name ($($bitmap.Width)x$($bitmap.Height))"
}

Write-Host 'Writing to' $public
Save-Png (New-Icon 32 $false) 'favicon-32.png'
Save-Png (New-Icon 192 $false) 'icon-192.png'
Save-Png (New-Icon 512 $false) 'icon-512.png'
Save-Png (New-Icon 180 $true) 'apple-touch-icon.png'

if ($OgImage) {
  # og-image.png (1200x630): white mark + app name and the tagline on the dark navy background.
  $appName = 'Rezumo'
  # Two lines, broken after 'interviews'.
  $tagline = "Land more interviews`nwith an AI-powered CV"
  $og = New-Object System.Drawing.Bitmap 1200, 630
  $g = [System.Drawing.Graphics]::FromImage($og)
  Set-Quality $g
  $g.Clear([System.Drawing.ColorTranslator]::FromHtml('#0F1629'))
  # A soft purple glow behind the logo.
  $glow = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glow.AddEllipse(150, -260, 900, 760)
  $glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush $glow
  $glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(90, [System.Drawing.ColorTranslator]::FromHtml('#5B4FD6'))
  $glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, [System.Drawing.ColorTranslator]::FromHtml('#5B4FD6')))
  $g.FillPath($glowBrush, $glow)
  
  $white = [System.Drawing.ColorTranslator]::FromHtml('#FFFFFF')
  $nameFont = New-Object System.Drawing.Font 'Segoe UI', 64, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $tagFont = New-Object System.Drawing.Font 'Segoe UI Semibold', 54, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  
  # The mark from logo-mark.svg (shapes within x 72-447, y 115-418), scaled to 96 px high.
  $markHeight = 96
  $scale = $markHeight / 303
  $markWidth = 375 * $scale
  $nameSize = $g.MeasureString($appName, $nameFont)
  $gap = 26
  $rowWidth = $markWidth + $gap + $nameSize.Width
  $left = (1200 - $rowWidth) / 2
  $top = 150
  $state = $g.Save()
  $g.TranslateTransform($left - 72 * $scale, $top - 115 * $scale)
  $g.ScaleTransform($scale, $scale)
  $brush = New-Object System.Drawing.SolidBrush $white
  $g.FillEllipse($brush, 118 - 46, 372 - 46, 92, 92)
  $pen = New-Object System.Drawing.Pen $white, 74
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $g.DrawLines($pen, [System.Drawing.PointF[]]@((New-Object System.Drawing.PointF 186, 152), (New-Object System.Drawing.PointF 270, 352), (New-Object System.Drawing.PointF 364, 248)))
  $g.DrawLine($pen, 322, 152, 410, 352)
  $g.Restore($state)
  $g.DrawString($appName, $nameFont, $brush, $left + $markWidth + $gap, $top + ($markHeight - $nameSize.Height) / 2)
  
  $format = New-Object System.Drawing.StringFormat
  $format.Alignment = [System.Drawing.StringAlignment]::Center
  $taglineBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#F5F6FA'))
  $g.DrawString($tagline, $tagFont, $taglineBrush, (New-Object System.Drawing.RectangleF 120, 320, 960, 200), $format)
  # A thin accent line under the tagline.
  $accent = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#8577EE'))
  $g.FillRectangle($accent, 560, 500, 80, 6)
  $g.Dispose()
  Save-Png $og 'og-image.png'
  
}

Write-Host 'Done.'
