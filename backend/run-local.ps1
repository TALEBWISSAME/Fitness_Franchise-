$ErrorActionPreference = 'Stop'

function Set-SecretEnvironmentVariable {
    param(
        [Parameter(Mandatory = $true)][string]$Name,
        [Parameter(Mandatory = $true)][string]$Prompt,
        [switch]$RemoveWhitespace
    )

    $secureValue = Read-Host -Prompt $Prompt -AsSecureString
    $pointer = [IntPtr]::Zero
    try {
        $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureValue)
        $plainValue = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
        if ($RemoveWhitespace) { $plainValue = $plainValue -replace '\s', '' }
        [Environment]::SetEnvironmentVariable($Name, $plainValue, 'Process')
    }
    finally {
        if ($pointer -ne [IntPtr]::Zero) {
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
        }
        if ($null -ne $secureValue) {
            $secureValue.Dispose()
        }
        Remove-Variable plainValue -ErrorAction SilentlyContinue
    }
}

try {
Write-Host 'Configuration locale Fitness Franchise (aucun secret ne sera enregistre dans le projet).'
Set-SecretEnvironmentVariable -Name 'DB_PASSWORD' -Prompt 'Mot de passe PostgreSQL du role fitness_app'

$smtpHost = Read-Host 'Serveur SMTP (par exemple smtp.gmail.com)'
if ([string]::IsNullOrWhiteSpace($smtpHost)) {
    throw 'Le serveur SMTP est obligatoire pour envoyer les liens de reinitialisation.'
}
$env:SMTP_HOST = $smtpHost.Trim()

$smtpPort = Read-Host 'Port SMTP [587]'
if ([string]::IsNullOrWhiteSpace($smtpPort)) { $smtpPort = '587' }
if ($smtpPort -notmatch '^\d{1,5}$' -or [int]$smtpPort -lt 1 -or [int]$smtpPort -gt 65535) {
    throw 'Le port SMTP doit etre un nombre entre 1 et 65535.'
}
$env:SMTP_PORT = $smtpPort

$smtpUsername = Read-Host 'Identifiant SMTP (souvent l''adresse e-mail expediteur)'
if ([string]::IsNullOrWhiteSpace($smtpUsername)) {
    throw 'L''identifiant SMTP est obligatoire.'
}
$env:SMTP_USERNAME = $smtpUsername.Trim()
Set-SecretEnvironmentVariable -Name 'SMTP_PASSWORD' -Prompt 'Mot de passe SMTP (pour Gmail, mot de passe d''application)' -RemoveWhitespace

$smtpFrom = Read-Host 'Adresse e-mail autorisee comme expediteur'
if ([string]::IsNullOrWhiteSpace($smtpFrom)) {
    throw 'L''adresse expediteur autorisee est obligatoire.'
}
$env:FITNESS_SMTP_FROM = $smtpFrom.Trim()
if ($env:SMTP_HOST -eq 'smtp.gmail.com' -and $env:SMTP_USERNAME -ne $env:FITNESS_SMTP_FROM) {
    throw 'Pour Gmail, utilise la meme adresse dans Identifiant SMTP et Adresse expediteur.'
}
$env:SMTP_AUTH = 'true'
$env:SMTP_STARTTLS = 'true'
$env:FITNESS_EMAIL_CONFIRMATION_ENABLED = 'true'
$env:FITNESS_PASSWORD_RESET_URL = 'http://localhost:8080/api/auth/password-reset'

Push-Location $PSScriptRoot
try {
    & .\mvnw.cmd spring-boot:run
    if ($LASTEXITCODE -ne 0) {
        throw "Le backend s'est arrete avec le code $LASTEXITCODE. Verifie le message affiche ci-dessus."
    }
}
finally {
    Pop-Location
}
}
finally {
    foreach ($name in 'DB_PASSWORD', 'SMTP_PASSWORD', 'SMTP_USERNAME', 'SMTP_HOST', 'SMTP_PORT', 'FITNESS_SMTP_FROM', 'SMTP_AUTH', 'SMTP_STARTTLS', 'FITNESS_EMAIL_CONFIRMATION_ENABLED', 'FITNESS_PASSWORD_RESET_URL') {
        [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
}
