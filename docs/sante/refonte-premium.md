# Refonte Santé — comparaison aux maquettes

Validation du 7 décembre 2026, sur la branche d’intégration. Les cinq références ont été consultées individuellement. Les captures réelles et références sont réunies dans `.tmp/sante-finalisation/galerie-comparative.html`.

| Référence | Réalisation | Adaptations justifiées |
| --- | --- | --- |
| 01-espace-sante.png | Bannière sportive, titre éditorial, IMC, mesures réelles, synthèse du dossier et accès au partage | L’historique du poids n’existe pas : aucune courbe inventée. L’arc IMC est décoratif, sans classification médicale ni objectif implicite. |
| 02-dossier-medical.png | Mesures, filtres avec compteurs, trois catégories, cartes compactes, états privés/partagés | Les formulaires existants et les anciennes descriptions libres sont conservés. Les vraies données remplacent les exemples de la maquette. |
| 03-dossier-medical-detail.png | Filtre Blessures, titre/détails/statut, édition avec date et note, confirmation de suppression | L’autorisation concerne toute l’entrée. Modifier son contenu la rend privée à nouveau. |
| 04-confidentialite-partage.png | Coach réel, permissions médicales et nutritionnelles séparées, explication et révocation | Choix par entrée plutôt que par catégorie ; aucune activation globale. Les erreurs ne sont pas assimilées à un état privé vérifié. |
| 05-mobile.png | Sections empilées, commandes tactiles, boutons et champs visibles à 320 px | La navigation existante est conservée ; aucune nouvelle barre mobile n’est créée. |

## Identité et ressources

Fond #0B0D0E, surfaces #111516, accent #FF6500. Titres blancs avec accent orange, dégradés discrets et typographie éditoriale locale à Santé. Les contrôles existants du profil sont réutilisés ; les icônes SVG suivent leurs traits et leur couleur. Aucun emoji décoratif ni nouvelle dépendance.

L’image sportive existante `frontend/public/images/home-premium/hero.png` est réutilisée sans modification. Aucune image, photo Nutrition, médaille ou maquette n’a été remplacée ou générée. Les maquettes ne sont jamais incorporées à l’interface.

Transitions courtes sur les commandes, apparition des rubriques et formulaires, mouvement léger de la photographie. Tous ces mouvements sont supprimés avec `prefers-reduced-motion: reduce`. Le code CSS est isolé dans `HealthPremium.css` et ses sélecteurs Santé.

## Vérification et limites

Trois vues et deux formulaires ouverts vérifiés aux largeurs 320, 375, 390, 768, 1024, 1440 et 1920 px, sans débordement horizontal du contenu ni contrôle hors écran. La vue autonome coach est vérifiée à 320, 390 et 1440 px.

À 768 px, le menu latéral partagé existant peut recouvrir une partie du contenu lorsqu’il est ouvert. Les parcours utilisent sa commande existante pour le fermer ; aucun fichier de navigation n’est modifié. Ce comportement préexistant reste à coordonner avec l’équipe.

La galerie distingue les captures de composant (haut de profil masqué temporairement uniquement pour cadrer la capture) et les captures normales de l’application avec navigation. Les captures finales attendent la fin des animations. Les états d’erreur réseau sont provoqués volontairement dans le navigateur ; ils ne constituent pas une panne réelle des services.
