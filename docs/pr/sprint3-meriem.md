# feat(sprint3): dossier santé, nutrition et socle des badges sportifs

Les adhérents peuvent gérer un dossier santé privé, composer des repas à partir
du catalogue et réutiliser leurs recettes personnelles. Les valeurs du journal
correspondent aux portions consommées, avec conservation des références et photos
au moment de l’enregistrement. Exemple : un plat de 579 kcal préparé en deux
portions contribue 289,5 kcal pour une portion, puis 434,25 kcal pour 1,5 portion.

Le profil propose également Mes badges. Le stockage et les règles 1/5/10 sont
implémentés et testés avec un événement de fin fictif sur une base isolée.
**L’attribution reste désactivée dans l’installation courante** : le modèle
d’activité n’a ni statut terminé ni événement de fin fiable. Une séance prévue
ne doit pas être interprétée comme terminée.

Le partage santé avec un coach reste indisponible, faute d’identité coach
authentifiée et de rattachement actif côté serveur. Aucune donnée santé n’est
partagée. Ces intégrations sont des dépendances de l’équipe, pas des fonctions
annoncées comme terminées dans cette PR.

Validation : build et lint frontend, 74 tests Node ; 130 tests backend réussis,
7 tests anciens ignorés par leurs conditions d’activation. Tests PostgreSQL
santé, nutrition et badges exécutés sur `health_test:55433`. Parcours Chromium :
CRUD santé et confidentialité, recette/journal/F5, photos et mobile, seuils des
badges, séances prévues exclues, absence de doublons concurrentiels et isolation.

Les migrations sont manuelles. Voir `docs/tests/sprint3-meriem-validation.md`
pour l’ordre SQL, le diagnostic du 404 et la démo. Inventaire des fichiers :
`docs/pr/sprint3-files.txt`. Aucun commit, push ou publication de PR effectué.
