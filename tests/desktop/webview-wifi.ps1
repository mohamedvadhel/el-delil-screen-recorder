param([int]$StudioPid,[string]$Action)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
function Find-StudioControl([string]$Name) {
  for ($i=0;$i -lt 40;$i++) {
    Start-Sleep -Milliseconds 350
    $hwnd = (Get-Process -Id $StudioPid).MainWindowHandle
    if ($hwnd -eq 0) { continue }
    $window = [Windows.Automation.AutomationElement]::FromHandle($hwnd)
    $items = $window.FindAll([Windows.Automation.TreeScope]::Descendants,[Windows.Automation.Condition]::TrueCondition)
    foreach ($item in $items) {
      if ($Name -eq "Lien temporaire*" -and $item.Current.ControlType -ne [Windows.Automation.ControlType]::Edit) { continue }
      if ($item.Current.Name -like $Name) { return $item }
    }
  }
  $labels = ($items | ForEach-Object {$_.Current.Name} | Where-Object {$_ -and $_ -notmatch '[0-9]{5}|http'} | Select-Object -First 25) -join ', '
  throw "Contrôle absent ($Name) : $labels"
}
function Invoke-StudioControl([string]$Name) {
  $control=Find-StudioControl $Name
  $control.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
}
if ($Action -eq 'open') {
  Invoke-StudioControl 'Partager'
  Invoke-StudioControl 'Connecter un appareil*'
  $link = Find-StudioControl 'Lien temporaire*'
  $link.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).Current.Value
} elseif ($Action -eq 'code') {
  (Find-StudioControl '[0-9][0-9][0-9][0-9][0-9][0-9]').Current.Name
} elseif ($Action -eq 'accept') {
  Invoke-StudioControl 'Autoriser et partager Studio'
}
