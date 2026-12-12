
# Backend

API et logique métier de l'application Fitness Franchise.

Technologie envisagée : Java / Spring Boot.

Le backend prendra notamment en charge l'authentification,
les utilisateurs, les salles, les équipements, les activités,
la progression et les fonctionnalités d'administration.

## Confirmation de l’adresse e-mail

Appliquer [la migration des confirmations](../database/migrations/add_email_confirmations.sql)
après `tables.sql`, puis configurer le backend avec les variables d’environnement suivantes.

| Variable | Valeur |
| --- | --- |
| `FITNESS_EMAIL_CONFIRMATION_ENABLED` | `true` pour activer l’envoi et la confirmation |
| `FITNESS_EMAIL_CONFIRMATION_URL` | URL publique complète de `/api/auth/confirm-email`, en HTTPS hors test local |
| `FITNESS_FRONTEND_URL` | Origine publique du frontend, utilisée pour le lien de retour vers la connexion |
| `FITNESS_SMTP_FROM` | Adresse d’expédition autorisée par le serveur SMTP |
| `SMTP_HOST`, `SMTP_PORT` | Serveur et port SMTP, port 587 par défaut |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | Identifiants du serveur SMTP |
| `SMTP_AUTH`, `SMTP_STARTTLS` | `true` par défaut. Pour un serveur SMTP local de test sans authentification ni TLS, les définir à `false`. |

Une inscription validée déclenche un envoi SMTP. Le lien expire après 24 heures
et la confirmation enregistre sa date à la première utilisation. La connexion
reste disponible pendant la confirmation. Si le serveur SMTP refuse l’envoi ou
est indisponible, le compte reste créé et un avertissement est journalisé avec
l’identifiant du compte. Les adhérents non vérifiés peuvent demander un nouvel
e-mail depuis leur profil. Chaque demande acceptée invalide le lien précédent
et déclenche un délai de 60 secondes, même si le serveur SMTP échoue.

Le profil adhérent affiche l’état de vérification enregistré en base. Les
comptes existants sans confirmation apparaissent comme non vérifiés et peuvent
continuer à se connecter. Lorsque la fonctionnalité est désactivée, le profil
indique que ce statut est indisponible.

La suite `EmailConfirmationPostgresTest` utilise le serveur SMTP GreenMail
sur l’interface de boucle locale. Elle s’exécute avec les paramètres de la base
PostgreSQL de test `RUN_W01_POSTGRES_TESTS` et `W01_TEST_DB_*`, après application
de la migration de confirmation sur cette base.

## Gestion des adhérents

Appliquer [la migration de gestion des comptes](../database/migrations/add_member_account_management.sql)
après les migrations des comptes et des confirmations avant de déployer le backend.
Les comptes existants restent actifs. Les champs historiques `nom` et `prenom`
alimentent les nouveaux champs lorsqu’ils existent.

L’espace ADMIN permet de modifier le nom, le prénom et le nom d’affichage.
Le blocage refuse les nouvelles connexions et révoque les sessions existantes.
Après déblocage, l’adhérent doit se reconnecter.

## Gestion des coachs

Appliquer [la migration des invitations coach](../database/migrations/add_coach_password_setup.sql)
après `add_member_account_management.sql`. Elle crée uniquement la table des
jetons d’invitation à usage unique; les jetons sont stockés sous forme de hash
et expirent après 24 heures.

La création d’un coach exige un serveur SMTP configuré. Le coach reçoit un lien
vers `/api/auth/set-coach-password` pour définir son propre mot de passe. Le
compte ne peut pas se connecter avant cette étape. Configurer
`FITNESS_COACH_PASSWORD_SETUP_URL` avec l’URL publique HTTPS de cet endpoint.
Le blocage invalide les sessions et le déblocage exige une nouvelle connexion.

## Attribution des coachs

Appliquer [la migration des attributions](../database/migrations/add_coach_assignments.sql)
après les migrations des comptes coachs et de gestion des adhérents. Elle crée
une relation vide : un adhérent au plus par coach grâce à la clé primaire
`member_id`, plusieurs adhérents possibles pour un même `coach_id`. Les
attributions ne sont ni préremplies ni déduites des anciennes séances.

L’API ADMIN expose `GET /api/admin/coach-assignments?search=&status=ALL&page=0`,
`PUT /api/admin/coach-assignments/{memberId}` avec `{ "coachId": 123 }`, et
`DELETE /api/admin/coach-assignments/{memberId}`. Les écritures exigent une
session ADMIN et un jeton CSRF ; le backend verrouille et revalide les rôles,
l’état bloqué et l’activation des deux comptes avant chaque attribution.

Les coachs actifs disposent de `GET /api/coach/adherents` et
`GET /api/coach/adherents/{memberId}`. Chaque requête vérifie en base le lien
courant et l’état actif des deux comptes ; le retrait ou le remplacement
révoque donc l’accès suivant sans attendre l’expiration de la session. Ces
réponses contiennent uniquement l’identité de base. Les routes actuelles de
séances et d’objectifs restent réservées à MEMBER ; aucune donnée médicale ou
nutritionnelle n’est exposée ou implicitement autorisée par l’attribution.
Les fonctionnalités futures de suivi côté coach devront appeler cette
autorisation serveur avant de lire les données d’un adhérent.

## Reinitialisation du mot de passe

Appliquer [la migration des jetons de reinitialisation](../database/migrations/add_password_reset_tokens.sql)
apres `tables.sql` et `add_member_account_management.sql`. Configurer le SMTP
avec `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_AUTH` et
`SMTP_STARTTLS`. L'URL du formulaire est configurable avec
`FITNESS_PASSWORD_RESET_URL` (par defaut `http://localhost:8080/api/auth/password-reset`).

La demande repond toujours de la meme facon, que l'adresse existe ou non. Les
jetons aleatoires sont stockes uniquement sous forme de hash, expirent apres une
heure et ne sont utilisables qu'une fois. L'emission est limitee a une demande
par compte et par minute. Apres changement, `access_version` est incremente,
ce qui invalide les sessions actives des adherents, coachs et administrateurs.
Le nouveau mot de passe respecte les memes limites que l'inscription.

## Gestion ADMIN des machines

Le modèle `public.equipments` fournit actuellement le nom, le type et la
catégorie, sans référence métier ni état opérationnel. Appliquer
[la migration des statuts d’équipement](../database/migrations/add_equipment_status.sql)
après la création de `public.equipments` et avant de lancer cette version :
les lignes existantes reçoivent le statut `AVAILABLE`, puisque l’ancien modèle
ne distinguait pas les états. La migration n’ajoute ni ne supprime de machine
et ne modifie aucune séance.

`GET /api/admin/equipments` fournit les statistiques, la liste paginée et les
catégories disponibles. `POST`, `PUT /{id}` et `PUT /{id}/status` permettent
uniquement l’ajout et les mises à jour; aucune suppression n’est exposée afin
de préserver les séances liées par `equipment_id`. Ces routes sont réservées
à ADMIN et leurs écritures conservent CSRF.

Le catalogue `GET /api/equipments` conserve les champs existants et ajoute
`status`. Le formulaire de séance ne propose que les équipements
`AVAILABLE`; le serveur revérifie le statut sous verrou avant chaque nouvelle
séance et refuse les autres états. Les filtres des séances continuent toutefois
à inclure les types du catalogue pour retrouver l’historique.

## Simulateur temporel ADMIN

Avant le redémarrage du backend, appliquer
[`add_global_time_simulator.sql`](../database/migrations/add_global_time_simulator.sql)
dans pgAdmin sur `fitness_franchise`, comme propriétaire des tables, après les
migrations des comptes, du statut des équipements, des séances, des repas, du
catalogue alimentaire et des badges. La migration ajoute uniquement l’état, le
journal et le registre des lignes produites par le simulateur.

`/admin/simulation` et `/api/admin/simulation/**` sont réservés au rôle ADMIN.
Le moteur fait évoluer les programmes, résultats, activités, repas issus du
catalogue existant et badges canoniques d’Adam et Sarah. Les deux comptes doivent
être actifs et attribués à un coach actif. Les données médicales et consentements
ne sont pas modifiés. La remise à zéro supprime seulement les identifiants
présents dans `simulation_records`; elle ne supprime ni les comptes ni leurs
données antérieures. Faire une sauvegarde de la base avant d’appliquer la
migration, comme pour toute évolution de schéma.
