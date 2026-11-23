# Sprint 3 — Lamia : coachs et programmes sportifs

## Périmètre et maquettes

Implémentation de la partie « LAMIA — Coachs et programmes sportifs » de [sprint03](sprint03), adaptée aux maquettes validées : fond sombre, accents orange, navigation latérale, indicateurs, liste d’adhérents, programme au centre, graphique et calendrier.

L’espace est accessible depuis **Programmes et coaching** dans le menu de l’application et dans la navigation de l’espace adhérent. Les pages du Sprint 2 conservent leur présentation actuelle.

| Tâche de Lamia | Réalisation |
|---|---|
| Espace personnel coach | Tableau de bord et navigation entre adhérents, programmes, performances et calendrier. |
| Adhérents suivis | Liste des seuls adhérents attribués au coach ; recherche et sélection. |
| Programmes personnalisés | Création pour un adhérent attribué, titre, date prévue, consignes et jusqu’à 30 exercices. |
| Consultation adhérent | Lecture des seuls programmes de son compte. |
| Exercices terminés | Saisie d’un résultat avec case « Exercice terminé », puis enregistrement. |
| Séries, répétitions et poids | Objectifs du coach et valeurs réellement réalisées, modifiables par l’adhérent. |
| Graphiques | Courbe des charges des exercices terminés, avec tableau détaillé accessible. |
| Calendrier | Navigation mensuelle, jours avec entraînements, sélection d’une date et ouverture du programme. |
| Comparaison des progrès | Première/dernière charge, différence en kg et volume réalisé. L’indicateur de progression moyenne compare chaque exercice séparément pour chaque adhérent. |
| Tests du suivi | Tests de validation, session/CSRF, rôles, propriété des résultats, persistance et réattribution. |
| Régression des séances | Tests existants réexécutés ; lecture de l’API des activités vérifiée avec une vraie session. |

Les valeurs de la maquette (12 adhérents, 86 séances, +12 %, etc.) ne sont pas codées en dur. Un compte vide affiche des zéros ou un état vide. Les initiales proviennent du nom du compte ; aucune photo ou date d’inscription fictive n’est présentée comme une donnée réelle.

## Modèle fonctionnel

Un programme correspond ici à un entraînement daté. Pour répéter une séance à une autre date, le coach crée un nouveau programme. Le planning automatique sur plusieurs semaines n’est pas implémenté ; aucun indicateur « semaine 3/8 » fictif n’est affiché.

Chaque exercice conserve un résultat modifiable : date réalisée, séries, répétitions, charge et état terminé. Toutes les séries saisies sont supposées avoir la même charge et les mêmes répétitions ; ce n’est pas un journal série par série. Les dates futures de réalisation sont refusées.

La progression d’un programme représente le pourcentage d’exercices terminés. Un programme en cours comporte au moins un exercice non terminé. Un entraînement terminé comporte uniquement des exercices terminés. Ces entraînements planifiés sont distincts des séances machines du Sprint 2.

Le graphique rapproche les noms d’exercice en ignorant la casse et les espaces superflus. Il utilise les dates réellement réalisées, tandis que le calendrier utilise les dates prévues. La moyenne des évolutions en pourcentage exclut les séries sans deux résultats et les charges initiales nulles ; les résultats de deux adhérents ne sont jamais fusionnés dans une même série.

## Installer les tables sur la base habituelle

Après le schéma et les migrations du Sprint 2, appliquer [sprint3_training.sql](../../database/migrations/sprint3_training.sql) dans pgAdmin, ou depuis la racine du dépôt :

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -h localhost -U fitness_app -d fitness_franchise -W -v ON_ERROR_STOP=1 -f 'database/migrations/sprint3_training.sql'
```

Adapter l’utilisateur si `fitness_app` n’est pas propriétaire du schéma. La migration est transactionnelle et réexécutable ; elle ajoute quatre tables sans modifier les anciennes activités ou les comptes :

- `coach_members` : un coach attribué par adhérent ; un coach peut suivre plusieurs adhérents.
- `training_programs` : propriétaire adhérent, coach créateur, titre, date et consignes.
- `training_exercises` : exercices ordonnés et objectifs chiffrés.
- `training_results` : résultat unique, modifiable, de chaque exercice.

Si le rôle PostgreSQL `fitness_app` existe, la migration lui accorde les droits nécessaires sur ces tables et leurs séquences. Le backend utilise sa configuration habituelle et la variable `DB_PASSWORD` ; aucun mot de passe n’est ajouté au code.

## Préparer le parcours coach / adhérent

Créer trois comptes fictifs avec le formulaire d’inscription, en choisissant les mots de passe localement :

- `coach.s3@example.test`, nom « Coach démo » ;
- `member.s3@example.test`, nom « Adhérent démo » ;
- `other.s3@example.test`, nom « Autre adhérent ».

Le formulaire d’inscription conserve toujours le rôle `MEMBER`. Pour une démonstration avant l’intégration de l’administration de Wissame, exécuter explicitement ces instructions dans pgAdmin sur les comptes fictifs :

```sql
BEGIN;
UPDATE public.adherents SET role = 'COACH'
WHERE lower(email) = 'coach.s3@example.test';

INSERT INTO public.coach_members(member_id, coach_id)
SELECT m.id, c.id
FROM public.adherents m CROSS JOIN public.adherents c
WHERE lower(m.email) = 'member.s3@example.test' AND m.role = 'MEMBER'
  AND lower(c.email) = 'coach.s3@example.test' AND c.role = 'COACH'
ON CONFLICT(member_id) DO UPDATE SET coach_id = EXCLUDED.coach_id;
COMMIT;
```

Se déconnecter puis se reconnecter après un changement de rôle. L’interface d’attribution, la gestion des comptes et l’administration restent dans le lot de Wissame. Son implémentation devra utiliser ou reprendre le contrat de `coach_members` ; aucune route d’administration n’est ajoutée dans ce lot.

## Démonstration reproductible

Une démonstration locale a été laissée en cours d’exécution à la fin de cette intervention : `http://localhost:5173`, backend sur `http://localhost:8080`, base fictive `fitness_franchise_s3_demo` sur le port PostgreSQL `55439`. Elle est séparée de votre base habituelle et ces processus devront être relancés après leur arrêt.

Comptes réservés à cette base de démonstration : `coach.s3@example.test`, `member.s3@example.test` et `other.s3@example.test`, avec le mot de passe de test `Sprint3-demo-2026`. Après connexion, ouvrir **Programmes et coaching** depuis la navigation. Le coach y trouve Karim et Sarah ; Karim possède deux entraînements et des résultats permettant de visualiser la progression. Ces identifiants ne sont pas créés sur la base habituelle.

1. Se connecter comme coach et ouvrir **Programmes et coaching**.
2. Sélectionner l’adhérent attribué et cliquer sur **Nouveau programme**.
3. Créer deux programmes datés, comportant le même exercice, par exemple « Squat », 3 séries de 10 répétitions.
4. Se connecter comme adhérent et ouvrir chaque programme. Cliquer sur **Renseigner**, saisir des dates distinctes passées ou du jour, puis 20 et 25 kg ; cocher « Exercice terminé » et enregistrer.
5. Vérifier les cases de statut, la progression et le graphique : première charge 20 kg, dernière charge 25 kg, évolution +5 kg. Le tableau indique des volumes de 600 et 750 kg.
6. Dans le calendrier, choisir le mois correspondant et ouvrir un entraînement depuis la liste de dates.
7. Se reconnecter comme coach : les résultats de l’adhérent apparaissent en lecture seule.
8. Se connecter avec l’autre adhérent : aucun programme du premier compte ne doit apparaître.
9. Se déconnecter/reconnecter pour vérifier la persistance ; ouvrir **Mes séances** pour retrouver le parcours du Sprint 2.

Après réattribution d’un adhérent, l’ancien coach perd l’accès à ses programmes. L’adhérent conserve son historique. Le nouveau coach accède aux programmes qu’il crée lui-même pour cet adhérent.

## API

Toutes les routes exigent une session. Les écritures utilisent le jeton CSRF existant. Le serveur résout le compte et son rôle en base, puis contrôle l’attribution ou la propriété ; masquer un élément dans React ne constitue pas l’autorisation.

| Méthode | Route | Usage |
|---|---|---|
| GET | `/api/training/context` | Rôle courant et liste d’adhérents attribués au coach. |
| GET | `/api/training/programs` | Programmes du membre ou du coach pour ses adhérents actuellement attribués. |
| POST | `/api/training/programs` | Création coach, réponse 201 avec `{ "id": ... }`. |
| PUT | `/api/training/exercises/{id}/result` | Résultat enregistré par son adhérent propriétaire, réponse 204. |

Exemple de programme :

```json
{
  "memberId": 2,
  "title": "Renforcement",
  "scheduledDate": "2026-11-21",
  "notes": "Repos de 90 secondes entre les séries.",
  "exercises": [{ "name": "Squat", "sets": 3, "repetitions": 10, "weightKg": 20 }]
}
```

Exemple de résultat :

```json
{
  "completed": true,
  "sets": 3,
  "repetitions": 10,
  "weightKg": 25,
  "performedDate": "2026-11-21"
}
```

## Vérifications du 21 novembre 2026

La compilation React et le lint ont été exécutés. Les tests JavaScript couvrent notamment le calendrier, les progrès personnels, les charges nulles, les exercices inachevés et les passages d’année. Les tests backend couvrent la validation des exercices, CSRF, l’identité issue de la session et les accès interdits.

Deux tests d’intégration PostgreSQL ont été exécutés sur une base jetable dédiée : migration appliquée deux fois, enregistrement/mise à jour des résultats, isolation des comptes et perte d’accès après réattribution.

Un scénario HTTP a été exécuté avec le vrai Spring Boot et une deuxième base PostgreSQL jetable : inscription, connexion, création coach, saisie adhérent, refus pour un autre adhérent, résultats conservés après déconnexion/reconnexion et lecture des activités du Sprint 2.

Les interactions et l’affichage ont été vérifiés dans Chrome à 1700 px et 390 px avec des fixtures isolées : recherche/sélection, création, calendrier, modification d’un résultat et menu mobile. Ces contrôles d’interface sont distincts du scénario de persistance. Les captures locales de cette vérification contiennent des données fictives et se trouvent sous `.tmp/coaching-desktop.png`, `.tmp/coaching-member.png` et `.tmp/coaching-mobile.png` ; elles ne sont pas intégrées à l’application.

Depuis `frontend` :

```powershell
npm.cmd run build
npm.cmd run lint
node --test --test-isolation=none src/api.test.js src/validation/*.test.js src/utils/*.test.js src/dev/*.test.js src/components/equipment/*.test.js
```

Depuis `backend` :

```powershell
.\mvnw.cmd test -q '-Dlogging.level.root=ERROR' '-Ddebug=false'
```

Pour activer spécifiquement les tests PostgreSQL de ce lot, préparer une base jetable nommée exactement `fitness_franchise_training_test`, sans données personnelles, et définir `TRAINING_TEST_DB_URL`, `TRAINING_TEST_DB_USER` et `TRAINING_TEST_DB_PASSWORD`. Ces tests préparent un schéma de comptes minimal, appliquent la migration et annulent les données de chaque cas. Ils n’utilisent pas la base habituelle `fitness_franchise`.

**Avant la présentation** : appliquer la migration et préparer les attributions sur votre propre base, répéter le parcours avec l’équipe, effectuer la revue et ajouter les preuves dans GitHub Projects. Aucune migration n’a été appliquée à la base habituelle pendant cette intervention ; aucun commit ou push n’a été effectué.
