$ErrorActionPreference = 'Stop'

# Read-only comparison of normal application data in the live database and a
# previously restored backup. Simulation-created rows are excluded using each
# database's own simulation_records ledger. No files or database rows are changed.
$pgBin = 'C:\Program Files\PostgreSQL\18\bin'
$liveDatabase = 'fitness_franchise'
$restoreDatabase = 'ff_restore_verify_20261212_131106'

$categories = [ordered]@{
    'Comptes (adhérents, coachs, admins)' = @('adherents')
    'Attributions coach-adhérent' = @('coach_assignments')
    'Programmes et exercices' = @('training_programs', 'training_exercises')
    'Séances et performances' = @('activities', 'activity_stats', 'training_results', 'badge_sessions', 'badge_session_activities', 'badge_session_programs')
    'Informations médicales et consentements' = @('health_records', 'health_items', 'health_history', 'health_measurement_shares', 'health_item_shares', 'health_nutrition_shares')
    'Repas et nutrition' = @('meals', 'nutrition_goals', 'nutrition_favorites', 'personal_recipes', 'food_catalog')
    'Badges' = @('sport_badges')
    'Machines de sport' = @('equipments')
}

# These columns, if present, are only removed from the stable account-content
# fingerprint. The report still compares the raw account fingerprint and labels
# differences limited to these columns as login-related.
$loginColumns = @('last_login', 'last_login_at', 'last_authenticated_at', 'last_seen_at', 'login_count', 'failed_login_attempts', 'failed_login_count')

# Ledger keys follow SimulationService.cleanup() and its ledger(table,id,key).
$simulationFilters = @{
    activities = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='activities' AND sr.record_id=t.id)"
    activity_stats = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='activity_stats' AND sr.record_id=t.id)"
    training_results = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='training_results' AND sr.record_id=t.exercise_id)"
    badge_sessions = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='badge_sessions' AND sr.record_id=t.id)"
    badge_session_activities = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='badge_session_activities' AND sr.record_id=t.activity_id) AND NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='badge_sessions' AND sr.record_id=t.session_id)"
    badge_session_programs = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='badge_session_programs' AND sr.record_id=t.program_id) AND NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='badge_sessions' AND sr.record_id=t.session_id)"
    training_exercises = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='training_exercises' AND sr.record_id=t.id)"
    training_programs = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='training_programs' AND sr.record_id=t.id)"
    meals = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='meals' AND sr.record_id=t.id)"
    sport_badges = "NOT EXISTS (SELECT 1 FROM public.simulation_records sr WHERE sr.table_name='sport_badges' AND sr.record_id=t.adherent_id AND sr.record_key=t.badge_code)"
}

$securePassword = Read-Host 'Mot de passe PostgreSQL de postgres (saisie masquée)' -AsSecureString
$passwordPointer = [IntPtr]::Zero
try {
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)

    function Invoke-ReadOnlyPsql([string]$Database, [string]$Sql) {
        $readOnlySql = "BEGIN TRANSACTION READ ONLY; $Sql; COMMIT;"
        $output = & "$pgBin\psql.exe" -X -q -w -v ON_ERROR_STOP=1 -h localhost -p 5432 -U postgres -d $Database -A -t -c $readOnlySql
        if ($LASTEXITCODE -ne 0) { throw "Échec de la requête en lecture seule sur $Database." }
        return @($output | ForEach-Object { [string]$_ } | Where-Object { $_ -ne '' })
    }

    $liveIdentity = Invoke-ReadOnlyPsql $liveDatabase "SELECT current_database() || '|' || current_user"
    $restoreIdentity = Invoke-ReadOnlyPsql $restoreDatabase "SELECT current_database() || '|' || current_user"
    if ($liveIdentity -ne 'fitness_franchise|postgres') { throw "Base principale inattendue: $liveIdentity" }
    if ($restoreIdentity -ne 'ff_restore_verify_20261212_131106|postgres') { throw "Copie restaurée inattendue: $restoreIdentity" }

    $loginColumnSql = "SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='adherents' AND column_name = ANY(ARRAY[$(($loginColumns | ForEach-Object { "'$_'" }) -join ',')]::text[]) ORDER BY column_name"
    $liveLoginColumns = @(Invoke-ReadOnlyPsql $liveDatabase $loginColumnSql)
    $restoreLoginColumns = @(Invoke-ReadOnlyPsql $restoreDatabase $loginColumnSql)
    $commonLoginColumns = @($liveLoginColumns | Where-Object { $restoreLoginColumns -contains $_ })
    $loginColumnDifference = @((Compare-Object -ReferenceObject $liveLoginColumns -DifferenceObject $restoreLoginColumns))
    $accountExpression = 'to_jsonb(t)'
    if ($commonLoginColumns.Count -gt 0) {
        $quotedLoginColumns = ($commonLoginColumns | ForEach-Object { "'$_'" }) -join ','
        $accountExpression = "to_jsonb(t) - ARRAY[$quotedLoginColumns]::text[]"
    }

    $results = @()
    $tableDetails = @()
    $anyUnexpected = $false
    foreach ($categoryName in $categories.Keys) {
        $currentCategoryRows = 0L
        $restoreRawCategoryRows = 0L
        $restoreNormalCategoryRows = 0L
        $categoryUnexpected = $false
        $categorySimulationDifference = $false
        $categoryLoginDifference = $false

        foreach ($tableName in $categories[$categoryName]) {
            $tableExistsSql = "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='$tableName')"
            $liveExists = Invoke-ReadOnlyPsql $liveDatabase $tableExistsSql
            $restoreExists = Invoke-ReadOnlyPsql $restoreDatabase $tableExistsSql
            if ($liveExists -ne 't' -or $restoreExists -ne 't') {
                $tableDetails += [pscustomobject]@{ Categorie=$categoryName; Table=$tableName; Actuel='—'; Copie='—'; CopieHorsSimulation='—'; 'Résultat'='TABLE ABSENTE' }
                $categoryUnexpected = $true
                continue
            }

            $rawExpression = 'to_jsonb(t)'
            $stableExpression = $rawExpression
            if ($tableName -eq 'adherents') { $stableExpression = $accountExpression }
            $normalFilter = if ($simulationFilters.ContainsKey($tableName)) { $simulationFilters[$tableName] } else { 'TRUE' }

            $rawSql = "SELECT count(*)::text || '|' || md5(COALESCE(string_agg(md5(($rawExpression)::text), '' ORDER BY md5(($rawExpression)::text)), '')) FROM public.$tableName t"
            $stableSql = "SELECT count(*)::text || '|' || md5(COALESCE(string_agg(md5(($stableExpression)::text), '' ORDER BY md5(($stableExpression)::text)), '')) FROM public.$tableName t WHERE $normalFilter"
            $liveRaw = (Invoke-ReadOnlyPsql $liveDatabase $rawSql) -split '\|', 2
            $restoreRaw = (Invoke-ReadOnlyPsql $restoreDatabase $rawSql) -split '\|', 2
            $liveStable = (Invoke-ReadOnlyPsql $liveDatabase $stableSql) -split '\|', 2
            $restoreStable = (Invoke-ReadOnlyPsql $restoreDatabase $stableSql) -split '\|', 2

            $currentCount = [long]$liveRaw[0]
            $restoreRawCount = [long]$restoreRaw[0]
            $restoreNormalCount = [long]$restoreStable[0]
            $currentCategoryRows += $currentCount
            $restoreRawCategoryRows += $restoreRawCount
            $restoreNormalCategoryRows += $restoreNormalCount

            $rawEqual = ($liveRaw[0] -eq $restoreRaw[0] -and $liveRaw[1] -eq $restoreRaw[1])
            $stableEqual = ($liveStable[0] -eq $restoreStable[0] -and $liveStable[1] -eq $restoreStable[1])
            if (!$stableEqual) {
                $tableStatus = 'ÉCART INATTENDU hors simulation/champs connexion'
                $categoryUnexpected = $true
            }
            elseif ($rawEqual) {
                $tableStatus = 'Identique'
            }
            elseif ($tableName -eq 'adherents') {
                $tableStatus = 'Différence limitée aux champs de connexion exclus'
                $categoryLoginDifference = $true
            }
            elseif ($simulationFilters.ContainsKey($tableName)) {
                $tableStatus = 'Différence brute expliquée par les lignes du registre simulateur'
                $categorySimulationDifference = $true
            }
            else {
                $tableStatus = 'Différence inattendue'
                $categoryUnexpected = $true
            }

            $tableDetails += [pscustomobject]@{
                Categorie=$categoryName
                Table=$tableName
                Actuel=$currentCount
                Copie=$restoreRawCount
                CopieHorsSimulation=$restoreNormalCount
                'Résultat'=$tableStatus
            }
        }

        if ($categoryUnexpected) { $categoryStatus = 'ÉCART À EXAMINER' }
        elseif ($categorySimulationDifference -and $categoryLoginDifference) { $categoryStatus = 'Conservé; écarts simulation et connexion attendus' }
        elseif ($categorySimulationDifference) { $categoryStatus = 'Conservé; écart brut dû à la simulation' }
        elseif ($categoryLoginDifference) { $categoryStatus = 'Conservé; différence de connexion uniquement' }
        else { $categoryStatus = 'Identique' }
        if ($categoryUnexpected) { $anyUnexpected = $true }

        $results += [pscustomobject]@{
            'Catégorie'=$categoryName
            'Lignes actuelles'=$currentCategoryRows
            'Copie brute'=$restoreRawCategoryRows
            'Copie hors simulation'=$restoreNormalCategoryRows
            'Résultat'=$categoryStatus
        }
    }

    Write-Output "Comparaison en lecture seule : $liveIdentity ↔ $restoreIdentity"
    if ($loginColumnDifference.Count -gt 0) {
        Write-Output 'ATTENTION : les colonnes de connexion candidates diffèrent entre les deux schémas; elles ne sont pas exclues de la comparaison.'
    }
    if ($commonLoginColumns.Count -gt 0) {
        Write-Output ("Champs de connexion omis uniquement du fingerprint stable des comptes : " + ($commonLoginColumns -join ', '))
    }
    elseif ($loginColumnDifference.Count -eq 0) {
        Write-Output 'Aucun champ de connexion candidat à omettre dans adherents.'
    }

    $results | Format-Table -AutoSize | Out-String -Width 240 | Write-Output
    Write-Output 'Détail par table :'
    $tableDetails | Format-Table -AutoSize | Out-String -Width 240 | Write-Output
    Write-Output 'Les tables simulation_state, simulation_events et simulation_records sont exclues des huit catégories; le registre sert uniquement à ignorer les lignes de données générées par le simulateur dans la copie restaurée.'
    if ($anyUnexpected) { exit 2 }
}
finally {
    if ($passwordPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer) }
    if ($securePassword) { $securePassword.Dispose() }
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
