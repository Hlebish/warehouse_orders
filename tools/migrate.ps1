$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Check-Result {
    if ($LASTEXITCODE -ne 0) { throw 'Stopped. Check the error above before retrying.' }
}
foreach ($cmd in 'git','gcloud','node','firebase') { Get-Command $cmd | Out-Null }
if ((git branch --show-current) -ne 'staff-catalog') { throw 'Use the staff-catalog branch.' }
if (git status --porcelain) { throw 'Use a clean checkout.' }
git fetch origin main
Check-Result
git merge-base --is-ancestor origin/main HEAD
Check-Result
gcloud auth print-access-token | node tools/catalog.mjs --upload
Check-Result
firebase deploy --project sklad-18f38 --only firestore:rules
Check-Result
firebase deploy --project sklad-18f38 --only hosting
Check-Result
Write-Host 'Check the catalog on https://sklad-18f38.web.app as an employee.'
if ((Read-Host 'If photos work and the repository is private, type VERIFIED') -ne 'VERIFIED') { throw 'Git cleanup paused.' }
git rm -r --cached -- assets/prototype prototype-photos.json
Check-Result
git commit -m 'Remove local catalog copies from the published tree after cloud verification'
Check-Result
git push origin HEAD:main
Check-Result
Write-Host 'Done. Original files remain locally, excluded from Hosting and Git.'
