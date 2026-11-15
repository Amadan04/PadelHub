param([string]$Pptx, [string]$Pdf, [string]$PngDir)
$app = New-Object -ComObject PowerPoint.Application
try {
  $pres = $app.Presentations.Open($Pptx, $true, $false, $false)  # ReadOnly, Untitled, WithWindow=false
  if ($Pdf) { $pres.SaveAs($Pdf, 32) }  # ppSaveAsPDF
  if ($PngDir) {
    New-Item -ItemType Directory -Force $PngDir | Out-Null
    Get-ChildItem $PngDir -Filter *.png | Remove-Item -Force
    $i = 1
    foreach ($s in $pres.Slides) { $s.Export((Join-Path $PngDir ("slide-{0:D2}.png" -f $i)), "PNG", 1600, 900); $i++ }
  }
  $pres.Close()
} finally { $app.Quit(); [System.Runtime.Interopservices.Marshal]::ReleaseComObject($app) | Out-Null }
"done"
