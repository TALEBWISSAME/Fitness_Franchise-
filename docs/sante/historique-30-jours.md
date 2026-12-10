# Historique privé sur 30 jours

La page anciennement « Santé, nutrition et badges » présente désormais un historique en lecture seule. La période comprend aujourd’hui et les 29 jours précédents, selon Europe/Paris. Les événements plus anciens ne sont pas supprimés, mais exclus de cette vue.

- Santé : événements réels sur les mesures, blessures, allergies et limitations, enregistrés à partir de l’installation de la migration. Les valeurs avant/après sont privées, rattachées à l’adhérent et conservées même après suppression d’une entrée. Une sauvegarde de valeurs inchangées n’ajoute pas d’événement. Les modifications annulées ne laissent pas d’événement.
- Nutrition : repas actuellement présents, selon leur date de repas et leurs portions consommées. Il ne s’agit pas d’un journal des modifications/suppressions des repas.
- Badges : récompenses persistantes selon leur date réelle d’obtention, sans nouvelle attribution dans la page historique.

## Migration

`database/migrations/add_health_history.sql`, après `add_health_record.sql`, à exécuter comme propriétaire des tables Santé. Ajoute health_history, son index et deux triggers sur les tables Santé uniquement. Aucun remplissage rétroactif, aucune modification des données existantes. La fonction utilise SECURITY DEFINER avec search_path fixe ; le rôle applicatif n’a que SELECT sur l’historique. La suppression du compte supprime aussi son historique via la FK.

La migration a été appliquée uniquement sur health_test:55433 pour validation. Son application sur la base habituelle nécessite une autorisation spécifique. Sans cette migration, le nouvel endpoint retourne healthAvailable=false et la page explique que le suivi Santé attend son activation.

## Sécurité et affichage

GET /api/me/history déduit l’adhérent de la session et contrôle son rôle réel MEMBER. Aucun paramètre propriétaire n’est accepté. Les coachs et administrateurs ne peuvent pas accéder à cet historique privé. Cache-Control: no-store. Les liens permettent de retrouver les écrans de saisie existants. Un rafraîchissement est proposé et la page se rafraîchit au retour de focus et chaque minute.

## Validation ciblée

Deux tests PostgreSQL réussis : création/modification/suppression, absence de doublons sans changement, rollback, période de 30 jours, exclusion des repas anciens/futurs, isolation entre adhérents et refus des autres rôles. Parcours navigateur réel sur base isolée : historique Santé, repas, badge, filtres, F5, clavier et largeur320px. Compilation et lint frontend réussis. Aucun commit/push et aucune migration sur la base habituelle.
