# Run with Windows PowerShell 5.1. Uses only the installed Vietnamese voice.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$voice=[Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime]::AllVoices |
  Where-Object Language -eq 'vi-VN' | Select-Object -First 1
if (!$voice) { throw 'Supply the two local PCM takes or install a Vietnamese system voice.' }
$asTask=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetGenericArguments().Count -eq 1
} | Select-Object -First 1
$awaitStream=$asTask.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime])
$dir=New-Item -ItemType Directory -Path out/dialogue -Force
foreach ($line in (Get-Content -Raw -Encoding UTF8 "$PSScriptRoot/takes.json" | ConvertFrom-Json)) {
  $s=[Windows.Media.SpeechSynthesis.SpeechSynthesizer]::new()
  $s.Voice=$voice
  $s.Options.AudioPitch=$line.pitch
  $s.Options.SpeakingRate=$line.rate
  $s.Options.IncludeWordBoundaryMetadata=$true
  $text=if ($line.spoken) {$line.spoken} else {$line.text}
  $result=$awaitStream.Invoke($null,@($s.SynthesizeTextToStreamAsync($text))).GetAwaiter().GetResult()
  $stream=[System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($result)
  $path=Join-Path $dir.FullName ([IO.Path]::GetFileName($line.file))
  $file=[IO.File]::Create($path)
  try {
    $stream.CopyTo($file)
    $words=foreach ($track in $result.TimedMetadataTracks) {
      foreach ($cue in $track.Cues) {
        [pscustomobject]@{at=$cue.StartTime.TotalSeconds;word=$cue.Text}
      }
    }
    Write-Host $voice.DisplayName $line.actor $file.Length 'bytes' @($words).Count 'markers'
    ConvertTo-Json -InputObject @($words) | Set-Content -Encoding utf8 "$path.json"
  } finally {
    $file.Dispose()
    $stream.Dispose()
    $s.Dispose()
  }
}
