# Sécurité Badges

- RôleMEMBER contrôlé dans les services personnels ; COACH et autres rôles refusés403.
- Identité dérivée exclusivement de la session et de`AccountStore`. Les champs falsifiés`adherentId`, `completedSessions` ou les codes de badge n’attribuent aucune récompense.
- Propriété vérifiée pour chaque activité, programme et séance. Une ressource d’un autre adhérent est refusée404.
- Sessions et CSRF existants réutilisés ; aucun changement de l’authentification globale, deWebConfig ou de la navigation.
- Les nouvelles écritures utilisentPOST/PUT, déjà compatibles avec les conventions CORS existantes ; les suppressions de suivi sont logiques viaPUT.
- Sources validées côté serveur : non vides, sans identifiant répété, propriétaire réel, dates cohérentes et non futures, exercices tous terminés avant confirmation de programme.
- Verrous par adhérent et transaction commune à la terminaison/attribution. Contraintes uniques pour les sources et les récompenses ; demandes répétées idempotentes.
- Les réponses personnelles ne sont pas mises en cache. Aucun contenu médical, nutritionnel ou identifiant d’un autre adhérent n’est inclus.
- Aucun journal applicatif ajouté avec des données personnelles. Le backend isolé utilise`spring.jpa.show-sql=false`.
- La démonstration est en mémoire, sans appel API ni donnée PostgreSQL. Le code de simulation est absent des bundles de production ; aucun compteur simulé n’est utilisé par le profil réel.

Le rôle PostgreSQL applicatif est une autorité de confiance, comme dans le projet existant ; aucuneRLS nouvelle n’est introduite. Les utilisateurs n’obtiennent pas d’accès SQL direct. Une intervention directe du propriétaire de la base n’est pas un parcours applicatif ; les futurs services d’édition/suppression des sources devront respecter la coordination de séances avant leur intégration.

Le compteur est désactivé par défaut. L’activation actuelle concerne seulement le backend isolé8082 ethealth_test:55433. Elle ne modifie aucun fichier de configuration versionné et n’autorise pas une migration sur la base habituelle.
