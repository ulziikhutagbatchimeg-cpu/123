# Marks two kinds of slide in each deck's manifest.json, so the slide viewer knows how to show them. Run it after
# render-slides.ps1, which rebuilds the manifests without these marks. Reads the .pptx files as zip archives, so it needs
# no PowerPoint.
#   ask:  a question slide (its badge says HOOK, YOU DO, HINGE, EXAM PRACTICE, EXIT TICKET and so on) whose clicks show the
#         answers. The viewer shows the question first and the answer on the next click.
#   exit: a slide whose click animation hides something. Its last picture misses that, so the viewer steps through it.
param(
  [string]$DeckRoot = (Join-Path $PSScriptRoot '..\decks'),
  [string]$SlideRoot = (Join-Path $PSScriptRoot '..\public\slides')
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
$R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
$A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
# The badges of the question slides, as they are written on the slide
$askBadges = @('HOOK', 'YOU DO', 'WE DO', 'HINGE', 'HINGE QUESTION', 'RETRIEVAL', 'EXAM PRACTICE', 'FIX IT', 'EVALUATE', 'EXIT TICKET', 'CHAPTER TEST', 'EASY', 'MEDIUM', 'HARD')

function Read-Xml($zip, [string]$name) {
  $entry = $zip.GetEntry($name)
  if (-not $entry) { return $null }
  $reader = New-Object System.IO.StreamReader($entry.Open())
  try { [xml]$reader.ReadToEnd() } finally { $reader.Close() }
}

function New-Ns($xml) {
  $ns = New-Object System.Xml.XmlNamespaceManager($xml.NameTable)
  $ns.AddNamespace('p', $P); $ns.AddNamespace('a', $A)
  return ,$ns
}

foreach ($course in Get-ChildItem -LiteralPath (Resolve-Path -LiteralPath $DeckRoot).Path -Directory) {
  foreach ($deck in Get-ChildItem -LiteralPath $course.FullName -Filter *.pptx | Sort-Object Name) {
    $manifestPath = Join-Path $SlideRoot "$($course.Name)\previews\$($deck.BaseName)\manifest.json"
    if (-not (Test-Path -LiteralPath $manifestPath)) { continue }
    $manifest = Get-Content -LiteralPath $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json

    # The slides in the order of the show: presentation.xml lists them, its relationships name their files
    $zip = [System.IO.Compression.ZipFile]::OpenRead($deck.FullName)
    $marks = @{}
    try {
      $pres = Read-Xml $zip 'ppt/presentation.xml'
      $rels = Read-Xml $zip 'ppt/_rels/presentation.xml.rels'
      $target = @{}
      foreach ($rel in $rels.Relationships.Relationship) { $target[$rel.Id] = $rel.Target -replace '^/ppt/', '' }
      $n = 0
      foreach ($id in $pres.SelectNodes('//p:sldIdLst/p:sldId', (New-Ns $pres))) {
        $n++
        $slide = Read-Xml $zip ('ppt/' + $target[$id.GetAttribute('id', $R)])
        $ns = New-Ns $slide
        $texts = @($slide.SelectNodes('//a:t', $ns) | ForEach-Object { $_.InnerText.Trim() })
        $ask = @($texts | Where-Object { $askBadges -ccontains $_ }).Count -gt 0
        # Only the main click sequence is rendered; effects started by clicking a shape are not
        $exit = @($slide.SelectNodes("//p:cTn[@nodeType='mainSeq']//p:cTn[@presetClass='exit']", $ns)).Count -gt 0
        $marks[$n] = @{ ask = $ask; exit = $exit }
      }
    } finally {
      $zip.Dispose()
    }

    $slides = New-Object System.Collections.ArrayList
    $asked = 0; $exits = 0
    foreach ($s in @($manifest.slides)) {
      $entry = [ordered]@{ slide = [int]$s.slide; steps = [int]$s.steps }
      $mark = $marks[[int]$s.slide]
      if ($mark -and $mark.ask -and $entry.steps -gt 1) { $entry.ask = $true; $asked++ }
      if ($mark -and $mark.exit) { $entry.exit = $true; $exits++ }
      [void]$slides.Add($entry)
    }
    $json = [ordered]@{ deck = $manifest.deck; slides = $slides } | ConvertTo-Json -Depth 4
    [System.IO.File]::WriteAllText($manifestPath, $json, (New-Object System.Text.UTF8Encoding $false))
    "$($course.Name)/$($deck.BaseName): $($slides.Count) slides, $asked question slides, $exits with a hiding animation"
  }
}
