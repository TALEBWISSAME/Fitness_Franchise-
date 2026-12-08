# Mes badges — validation actuelle et historique

La finalisation du8décembre2026 dans `integration/meriem-sprint3-20261205` remplace les anciennes dépendances décrites ici : [documentation Badges actuelle](../badges/README.md).

Le compteur réel utilise désormais des séances canoniques explicitement validées, pas le champ`activities.completed_at` de fixture. Le contrat«un programme actuel daté=une occurrence» et les trois changements partagés ont reçu un accord spécifique. L’activation et les migrations ont été testées uniquement surhealth_test:55433.

Les parcours réels Activités/Coaching→séance confirmée→attribution automatique sont validés. Résultats actuels :101tests frontend et183tests backend réussis, aucun échec/ignoré ; détails dans [validation.md](../badges/validation.md). La célébration est désormais un dialogue accessible fermé par l’utilisateur, avec plusieurs trophées présentés séquentiellement ; elle n’expire plus automatiquement à4,5secondes.

Démo de développement conservée : http://127.0.0.1:5174/#demo-badges ; mémoire uniquement, aucun appelAPI. Les codes1/5/10, les médailles et la compatibilité des données sont conservés.

Les anciens scripts`database/tests/badges_completion_fixture.sql` et`demo_sprint3_badge.sql` ne sont pas des migrations à livrer et ne prouvent pas le raccordement actuel. Ne pas les appliquer à la base habituelle. Pour démarrer et tester, suivre [le guide Windows actuel](../badges/demarrage-windows.md).

## Rapport historique conservé ci-dessous

Les commandes, branches et nombres qui suivent décrivent la version précédente. Ils ne doivent pas être utilisés comme procédure actuelle d’installation.

# Mes badges — vitrine sportive et aperçu sans PostgreSQL

Branche : `feat/meriem-sprint3-sante-nutrition-badges`.

## Ouvrir l’aperçu avec une base incomplète ou sans backend

Depuis la racine du dépôt, dans PowerShell :

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev
```

Ouvrir **http://localhost:5173/#demo-badges** directement. Si Vite utilise un autre
port, conserver le chemin `/#demo-badges` sur l’URL indiquée dans son terminal.
Le chargement direct/F5 est pris en charge ; le lien Retour au site quitte l’aperçu.

Cet aperçu n’exige aucun compte, aucune migration et aucun backend. L’entrée
de développement contourne le montage du fournisseur d’authentification :
**aucun appel API**, y compris vers `/me`, et aucune écriture PostgreSQL.
La bannière **Mode démo · Données fictives** reste visible pendant l’utilisation.
L’état est conservé uniquement en mémoire : F5 revient au scénario 0.

## Scénario de 30 secondes

1. **0–10 s** : scénario **0 séance terminée**, cliquer **Simuler une séance
   terminée**. Premier entraînement est obtenu, avec le message Trophée débloqué.
2. **10–20 s** : choisir **4 séances terminées**. Lire **4 sur 5 · Encore 1 séance**.
   Simuler : En bonne voie est obtenu. Le badge du premier palier était déjà acquis
   dans ce scénario ; il ne rejoue pas d’animation et n’invente pas de date.
3. **20–30 s** : choisir **9 séances terminées**, simuler : Cap des 10 est obtenu
   et la carte devient **Collection complète**. Réinitialiser revient au scénario
   9 sans célébration ni date inventée. Choisir 0 recommence la collection.

Le changement de scénario et Réinitialiser restaurent le scénario sélectionné.
Chaque transition observée joue une seule célébration de 4,5 secondes : éclat
sur la médaille, particules dorées et confirmation textuelle. Un incrément qui
ne franchit pas de seuil ne rejoue pas la célébration. Les badges déjà acquis
au premier chargement s’affichent directement. En mode réduction des animations,
le texte reste visible pendant la même durée, sans particules ni animations.

## Profil normal et dépendances réelles

**Mon profil → Mes badges** utilise le même `BadgeShowcase` et les mêmes médailles
que l’aperçu. Il charge uniquement les données de la session depuis
`POST /api/me/badges/sync`, avec le CSRF existant. Actualiser relit la progression.
Les dates ne s’affichent que si une date d’obtention valide est fournie.

L’inspection du modèle actuel confirme que `Activity` et `ActivityRequest`
ne portent ni statut de fin ni événement de fin. Une activité datée ou une
réservation prévue n’est pas une preuve de séance terminée. L’attribution réelle
reste donc désactivée par défaut.

L’état normal affiche :

> Le suivi des trophées sera disponible après l’intégration des séances terminées

Il ne présente aucune barre de progression ni compteur de séances à zéro lorsque
la progression est inconnue. Les critères des trois paliers restent visibles.
Si une actualisation échoue, les récompenses déjà lues sont conservées, sans
présenter leur progression comme actuelle. La première lecture disponible après
une indisponibilité initiale ne célèbre pas les anciennes récompenses.

Dépendances à intégrer par l’équipe :

- `database/migrations/add_sport_badges.sql` pour le stockage réel s’il manque.
  Le backend reconnaît désormais l’absence de cette table et retourne un état
  indisponible propre, sans tenter une attribution ni déclencher une erreur SQL.
- Un événement serveur de fin authentifié, relié à l’adhérent. L’adaptateur
  existant attend `public.activities.completed_at TIMESTAMPTZ`, NULL tant que
  l’activité n’est pas terminée. Ce champ n’est pas ajouté par cette refonte.
- Après intégration du contrat, activer explicitement
  `fitness.badges.completed-sessions-enabled=true`. Si l’équipe choisit un autre
  modèle de fin, adapter `CompletedSessionCounter` à sa source fiable.

La règle serveur reste 1/5/10 ; les séances prévues et événements futurs sont
exclus et chaque ligne terminée est comptée une seule fois. La clé unique
adhérent/badge empêche les attributions concurrentes en double. Les badges
obtenus restent acquis. Aucune modification n’a été faite aux séances, à la santé,
à la nutrition ou à leurs migrations pour fabriquer un signal de fin.

## Développement et production

La convention `*.dev.jsx` et l’import paresseux conditionné par
`import.meta.env.DEV` sont réutilisés dans `main.jsx`. Le composant d’aperçu et le
modèle de simulation ne sont pas inclus dans le JavaScript de production.
L’URL `/#demo-badges` dans `vite preview` n’ouvre pas la démo ; elle mène à l’app
normale. Aucun bouton de simulation n’est exposé en production.

## Résultats de vérification

### Démonstration et interface

- Trois déblocages 0→1, 4→5, 9→10 ; réinitialisation du scénario ; collection complète.
- Aucun appel API observé en parcourant toute la démo, backend non requis.
- Aucun déblocage animé au chargement, au changement de scénario, à la
  réinitialisation ou après F5 ; une seule animation pour chaque nouveau palier.
- Après expiration de la célébration, un incrément hors palier ne la rejoue pas.
- Commandes utilisables au clavier avec Tab, sélection native et Entrée ; le
  focus reste visible. Message annoncé via une région `role=status`/`aria-live`.
- Chromium en mouvement normal et `prefers-reduced-motion: reduce` : confirmation
  lisible, animations et particules supprimées dans le second cas.
- Largeurs 320, 375, 640 et 1365 px : pas de défilement horizontal. Sur téléphone,
  le prochain trophée précède la collection disposée sur une seule colonne.
- Build de production inspecté et ouvert via `vite preview` : aucune route de
  démo, aucun module `BadgesPreview.dev`, aucune commande Simuler ni modèle de
  simulation dans le JavaScript distribué ; accès direct sans aperçu.

### Profil normal et serveur

- Parcours authentifié réel sur la base **isolée** `health_test:55433` : table
  sport_badges temporairement renommée, réponse 200 indisponible, progression
  NULL et écran sans faux zéro ; table restaurée ensuite. Même état avec table
  présente et signal de fin désactivé. Affichage mobile 320/375 vérifié.
- Suite backend complète : **138 tests recensés, 131 réussis, 7 ignorés**, aucun
  échec. Les 7 tests historiques opt-in utilisent d’autres configurations et n’ont
  pas été activés sur la base habituelle. Les tests PostgreSQL badges ont été
  exécutés : seuils, anciennes séances terminées fictives, concurrence et isolation.
- Ces tests de seuils emploient un signal **fictif sur base isolée**. Il n’est pas
  possible de valider un véritable événement de fin depuis Mes séances tant que
  l’intégration de l’équipe manque. Ne pas présenter ces résultats comme une
  attribution réelle fonctionnelle sur fitness_franchise.
- Frontend : **77 tests Node réussis**, lint sans avertissement et build réussi.

Commandes depuis `frontend/` :

```powershell
npm.cmd run lint
$badgeFrontendTests = @(rg --files src -g '*.test.js')
node --test $badgeFrontendTests
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173
# http://127.0.0.1:4173/#demo-badges doit afficher l’app normale, pas la démo.
```

Pour les tests backend : depuis `backend/`, `.\mvnw.cmd test` si le wrapper
fonctionne, sinon `mvn test` avec Maven installé dans le PATH. Les intégrations
PostgreSQL badges nécessitent la base isolée et les variables décrites dans
`sprint3-meriem-validation.md`. Aucune base habituelle n’a été modifiée.

## Fichiers de la refonte

- `frontend/src/components/SportBadges.jsx` et `SportBadges.css` : adaptation réelle,
  thème, états et animations.
- `frontend/src/components/BadgeShowcase.jsx` : présentation partagée.
- `frontend/src/components/TrophyMedal.jsx` : trois médailles SVG originales.
- `frontend/src/components/BadgesPreview.dev.jsx` : contrôles de démonstration.
- `frontend/src/dev/badgeDemo.js` : simulation en mémoire, développement seulement.
- `frontend/src/hooks/useBadgeCelebration.js` : observation et célébration unique.
- `frontend/src/utils/badgeTrophies.js` et `badgeTrophies.test.js` : progression,
  dates et tests des scénarios.
- `frontend/src/main.jsx` : entrée de développement sans fournisseur d’authentification.
- `backend/src/main/java/com/fitnessfranchise/backend/badges/BadgeService.java` :
  réponse explicite si la table manque.
- `backend/src/test/java/com/fitnessfranchise/backend/badges/BadgeUnavailableTest.java`.
- `docs/tests/badges-vitrine.md` et `docs/pr/sprint3-files.txt`.

Les modifications antérieures de connexion et d’alignement du profil sont
conservées sans retouche. Les nouveaux changements restent à relire : aucun
indexage, commit ou push n’a été effectué pendant cette refonte.
