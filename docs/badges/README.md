# Badges sportifs — Sprint 3

Finalisation du 8 décembre 2026, dans `Fitness_Franchise-integration-sprint3`, branche `integration/meriem-sprint3-20261205`.

Trois récompenses réelles : Bronze/Premier entraînement(1), Argent/En bonne voie(5), Or/Cap des10(10). Les codes existants et dates historiques sont conservés. Une séance identifiée et explicitement confirmée est comptée une seule fois ; un exercice ou une activité simplement enregistrée ne suffit pas.

Fonctionnalités : tableau des récompenses, collection filtrable et triable, progression réelle, médailles existantes avec finitions métalliques, dialogue accessible et séquentiel, persistance, annulation/suppression du suivi, invalidation après correction Coaching. La démo0/4/9 reste réservée au développement.

- [Architecture et routes](architecture.md)
- [Règles métier](regles-metier.md)
- [Contrat et trois changements partagés autorisés](integration-seances.md)
- [Sécurité](securite.md)
- [Comparaison graphique](refonte-premium.md)
- [Résultats de validation](validation.md)
- [Démarrage Windows et parcours manuel](demarrage-windows.md)
- [Migrations des trois modules et sauvegarde](migrations-sprint3.md)
- [Liste des fichiers modifiés](fichiers-modifies.txt)

Application isolée : http://127.0.0.1:5174/ → Mon espace → Mes badges. Démo : http://127.0.0.1:5174/#demo-badges. Galerie locale : `.tmp/badges-finalisation/galerie-comparative.html`.

Le compteur reste désactivé par défaut dans le code. Il est activé uniquement au démarrage du backend isolé8082, après migration et tests du raccordement. Ne pas activer ce paramètre sur la base habituelle avant validation de l’équipe.

Aucun commit, push, merge, déploiement ni migration sur la base habituelle n’a été réalisé. Santé, Nutrition, authentification globale, navigation et sidebar sont préservés.

Complément : les raccordements Badges ont été rejoués dans le build normal sur une copie de la base habituelle, restaurée/migrée et utilisée par un compte non superutilisateur. Le retour de focus est corrigé sans changer le métier. Voir [l’intégration finale](../pr/integration-finale-20261208.md).
