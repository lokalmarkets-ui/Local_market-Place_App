# Run from PowerShell after signing into the separate Lokal Market profile.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$previousHome = $env:SUPABASE_HOME
try {
  if ($env:SUPABASE_ACCESS_TOKEN) { throw 'Use a fresh terminal without a SUPABASE_ACCESS_TOKEN override.' }
  $env:SUPABASE_HOME = Join-Path $HOME '.supabase-lokal-market'
  $cli = Join-Path $root 'node_modules\.bin\supabase.cmd'
  $profileFile = Join-Path $PSScriptRoot 'lokal-market.json'
  $inventory = & $cli projects list --profile $profileFile --output-format json
  if ($LASTEXITCODE -ne 0) { throw 'Sign into the Lokal Market profile first.' }
  $project = ($inventory | ConvertFrom-Json).projects | Where-Object { $_.ref -ceq 'upzkgzhhumieymhxsaeo' }
  if (!$project) { throw 'Lokal Market project unavailable. Check the browser account and membership.' }
  if ($project.organization_id -cne 'cwxttbzcxviumucuyrjy' -or $project.region -cne 'ap-southeast-1') {
    throw 'Project organization or region does not match. No further action taken.'
  }
  Write-Output 'Verified Lokal Market project, organization and Singapore region.'
} finally {
  $env:SUPABASE_HOME = $previousHome
}
