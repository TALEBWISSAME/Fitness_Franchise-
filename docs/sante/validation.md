# Validation Santé — 7 décembre 2026

Dossier : `Fitness_Franchise-integration-sprint3` ; branche : `integration/meriem-sprint3-20261205`.

## Résultats techniques

| Vérification réellement exécutée | Réussis | Échecs | Ignorés |
| --- | ---: | ---: | ---: |
| Frontend, `node --test src/**/*.test.js` | 99 | 0 | 0 |
| Backend complet, Maven et PostgreSQL isolé | 177 | 0 | 0 |
| Parcours navigateur Santé principaux | 14 groupes | 0 | 0 |
| Parcours Santé complémentaires | 8 groupes | 0 | 0 |
| Non-régression Nutrition | 44 groupes | 0 | 0 |

Les groupes navigateur ne sont pas des tests unitaires supplémentaires. Les 44 groupes Nutrition regroupent functional13, additional6, six-recipes5, photos3, edges4, categories6 et coherence7. La suite photos contient 180 contrôles de chargement/association aux trois largeurs. Trois groupes supplémentaires de captures et de navigation Coaching sont réussis, sans erreur, dans `visuels-results.json`. La galerie contient48captures réelles et5comparaisons ; ses58images chargent toutes dans Chromium.

Lint : réussi sans avertissement de règle. Compilation Vite : réussie, module principal 493,37 ko avant gzip ; la dernière compilation ne signale aucun avertissement. Aucun ajout de dépendance.

Les suites Java PostgreSQL historiques ont également été activées sur leurs bases isolées dédiées, au même port 55433. Aucune suite n’a utilisé la base habituelle.

## Preuves

Dans `.tmp/sante-finalisation/` : `frontend-tests.log`, `lint.log`, `build.log`, `backend-full.log`, `browser-results.json`, `edge-results.json`, `visuels-results.json`, `regression/` et `captures/`. Les comptes et captures sont fictifs et restent locaux, hors Git.

Les 8 nouveaux tests `HealthSharingPostgresTest` utilisent de vraies sessions Spring, CSRF, requêtes HTTP MockMvc et PostgreSQL :

1. Privé par défaut, partage individuel, contrôle du rôle, du propriétaire et du coach attendu.
2. Modification médicale/corporelle révoquée, valeur inchangée préservée, effacement et suppression en cascade.
3. Calcul Nutrition réutilisé : plat579kcal, 2portions préparées et1consommée →289,5kcal ; indicateurs, objectifs et historique filtrés indépendamment, sans détails alimentaires.
4. Changement A→B→A et rupture/rétablissement : aucun consentement réactivé.
5. Session, CSRF, autre adhérent/coach et refus de toutes les écritures coach.
6. Changement de coach concurrent à une activation : verrouillage puis refus409 de l’interface périmée.
7. Trigger désactivé : partage et lecture coach bloqués ; dossier personnel et révocation globale disponibles.
8. Révocation concurrente à une lecture : la lecture en cours finit, la révocation est validée, puis la lecture suivante ne reçoit plus les données.

Les deux migrations nouvelles ont été exécutées deux fois sur `health_test`, sans doublon. Le trigger a été installé après accord explicite de Meriem limité à cette base.

## Parcours navigateur Santé

CRUD des trois catégories et mesures, IMC réel sans diagnostic, descriptions anciennes, suggestions Latex, champs facultatifs, limite300caractères, validation, confirmations et annulations, états vides, F5, reconnexion, partage et révocation, refus croisés, absence de coach, interface périmée, session expirée, CSRF, erreurs503 volontairement injectées et réessai. Les réponses API ont été inspectées indépendamment du rendu React.

Clavier : activation/révocation par Espace, confirmation, focus conservé après requête et révocation globale, annulation et retour au bouton d’ajout. Animations réduites : contenu disponible sans mouvement. Aucun `pageerror` JavaScript dans les parcours réussis. Les refus401/403/404/405/409 attendus et les503 injectés sont distingués des erreurs inattendues.

Responsive : trois vues ×sept largeurs320/375/390/768/1024/1440/1920 ; deux formulaires ouverts ×sept largeurs ; coach320/390/1440. Contrôles et contenu visibles sans défilement horizontal. Il s’agit d’une vérification navigateur ciblée, pas d’une certification WCAG exhaustive.

## Non-régression et périmètre

Nutrition : 30recettes/photos, recherche, six catégories, favoris, journalCRUD/dates, portions et totaux, recettes/photos privées, objectifs, historique, F5/reconnexion et confidentialité. Les services de calcul existants sont appelés sans modification.

Les parcours Accueil, Profil, Activités, Catalogue et Coaching sont vérifiés en lecture/navigation. Les suites backend existantes de coaching sont incluses dans les177tests. Aucun programme d’un utilisateur existant n’a été modifié.

Le contrôle SHA256 par rapport à la sauvegarde initiale de470fichiers montre que, hors documentation mise à jour, seuls `MedicalRecordService.java` et `HealthRecord.jsx` ont changé parmi les fichiers déjà présents. Les autres fichiers de cette mission sont nouveaux et propres au partage/Santé. Les modifications Nutrition et Badges préexistantes sont conservées.

## Limites et coordination avant livraison équipe

- Le composant coach est opérationnel et testé via une page de développement autonome, absente du build production. Son montage dans Coaching n’a pas été effectué : il nécessite la validation de Lamia.
- L’installation du trigger sur une base d’équipe/habituelle nécessite une autorisation distincte. Sans protection active, les nouveaux partages et les lectures coach sont volontairement indisponibles.
- L’historique du poids n’existe pas ; aucune courbe fictive. L’IMC reste indicatif.
- Le menu partagé ouvert à768px peut recouvrir le contenu ; utilisation de sa commande de fermeture existante, sans correction globale.
- Une information déjà reçue par un coach ne peut pas être effacée à distance après révocation.

Implémentation Santé validée dans l’environnement isolé. Intégration de navigation coach et déploiement des migrations restent à coordonner ; aucun commit, push, merge ni migration sur la base habituelle.
