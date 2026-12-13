Register-ArgumentCompleter -Native -CommandName ipfix -ScriptBlock {
  param($wordToComplete, $commandAst, $cursorPosition)
  $commands = @('init','config','health','ready','summary','views','flows','quality','alerts','inventory','enrich','export','metrics','performance','benchmarks','events','api')
  $options = @('--help','-h','--version','-v','--json','-j','--jq','-q','--template','-t','--source','--destination','--exporter','--vm','--sourceVm','--destinationVm','--mac','--protocol','--port','--asn','--hours','--limit','--format','--includeTest','--id','--ip')
  $words = @($commandAst.CommandElements | ForEach-Object { $_.Extent.Text })
  $candidates = $options
  if ($words.Count -le 1) { $candidates = $commands }
  elseif ($words[1] -eq 'config' -and $words.Count -eq 2) { $candidates = @('show','path','unset') }
  elseif ($words[1] -eq 'flows' -and $words.Count -eq 2) { $candidates = @('get') }
  elseif ($words[-1] -eq '--format') { $candidates = @('csv','json') }
  $candidates |
    Where-Object { $_ -like "$wordToComplete*" } |
    ForEach-Object { [System.Management.Automation.CompletionResult]::new($_, $_, 'ParameterValue', $_) }
}
