# Refonte Nutrition — rapport du 7 décembre 2026

Travail dans `C:\Users\merie\Desktop\TPM1\Fitness_Franchise-integration-sprint3`, branche `integration/meriem-sprint3-20261205`, HEAD `ac2c723`. Aucun commit, push, merge ou ajout à l’index. Aucune migration sur `fitness_franchise`.

## Préservation

Avant modification, sauvegarde vérifiée de **449 fichiers** suivis et non suivis utiles : `.tmp/nutrition-premium/avant-refonte.zip`. Chaque contenu a été relu dans l’archive et comparé à son SHA256. Le manifeste est `baseline.json` dans le même dossier.

Les neuf maquettes ont été retrouvées et examinées dans **`maquettes/` à la racine du dossier d’intégration**. `docs/nutrition/maquettes/` n’existait pas lors de cette mission. Aucun fichier déplacé. Le projet original et la sauvegarde externe n’ont pas été modifiés.

Les 30 photographies validées sont inchangées. Les modules Santé, Badges, Coaching, Administration, authentification, navigation et fichiers partagés n’ont reçu aucune modification supplémentaire. Les modifications préexistantes, notamment celles de Santé et Badges, sont conservées. Les bannières réutilisent les photos culinaires validées et `functional.png`, sans génération ni nouvelle dépendance.

## Résultat par interface

| Maquette | Réalisation | Adaptations réelles |
| --- | --- | --- |
| 01 · Mon journal | Bannière éditoriale, photo à droite, cercle calorique, macros, objectifs et journal compact | Aucun objectif ni progression inventés ; cercle neutre sans repère configuré |
| 02 · Journal vide | Composition photo/texte et actions Ajouter/Explorer | Le message suit la date ; aucune fausse consommation |
| 03 · Bibliothèque | 30 photos, tuiles de catégories et compteurs, recherche, grille, favoris et macros compactes | Aucun faux avis, popularité ou recommandation personnalisée |
| 04 · Fiche | Grande photo, titre, ingrédients et quantités alignés, étapes numérotées, bilan et portions | Modale native conservée ; quantités et total du plat suivent les portions ; cases locales réinitialisées à la fermeture |
| 05 · Personnelles | Vue privée distincte, grille avec grandes photos et alternative neutre, état vide, CRUD et réutilisation | Aucune recette créée pour remplir les comptes normaux |
| 06 · Évolution | Bannière sportive existante, graphique sept jours, moyennes, répartition énergétique et tableau | Pas de périodes non prises en charge, de poids/IMC ni de tendances fictives |
| 07 · Repas | Trois espaces sur grand écran : recherche, composition et bilan ; total préparé/consommé | Nom, date et portions existants conservés ; ni heure ni brouillon ni conseil médical simulés |
| 08 · Objectifs | Modale en deux espaces, champs et curseurs synchronisés, aperçu et répartition | Saisie volontaire, valeurs inconnues conservées, aucune recommandation automatique |
| 09 · Mobile | Hiérarchie verticale, navigation Nutrition compacte, dialogues défilants, contrôles accessibles | La navigation générale de l’équipe est conservée exactement |

Les photographies de bannières diffèrent des scènes illustratives des maquettes : les ressources validées existantes ont été réutilisées. Il s’agit d’une adaptation fidèle de composition, pas d’une reproduction pixel par pixel. La validation visuelle finale appartient à Meriem.

## Calculs et interactions

Le serveur, les contrats API et les règles de confidentialité n’ont pas été réécrits. Calcul définitif inchangé : référence × grammes / 100, puis plat × portions consommées / portions préparées. **579 kcal / 2 × 1 = 289,5 kcal**, vérifié après ajout, modification et F5.

La répartition énergétique utilise exclusivement protéines × 4, glucides × 4 et lipides × 9. Son total est identifié « kcal · macros » et peut différer des calories du catalogue ; aucun chiffre n’est ajusté pour masquer cet écart. Aucune répartition complète n’est tracée à partir de valeurs inconnues ou partielles. Les vrais zéros sont conservés.

Les objectifs vides restent désactivés. Les curseurs ne modifient pas les autres champs. Les grammes du plat entier ne changent pas lorsqu’on modifie les portions du formulaire. Les anciennes données, les photos privées et les instantanés restent conservés.

Transitions locales rapides : sections, sélection, indicateur calorique, favoris, survol des photos et boutons. `prefers-reduced-motion` les désactive. Les dialogues natifs gèrent le clavier et le focus ; un défaut de retour du focus des objectifs a été découvert et corrigé pendant cette mission.

Le fromage blanc est complété par une **nouvelle référence précise**, sans transformer l’ancien aliment non précisé : voir [source Ciqual et migration](sources-ciqual.md).

## Tests réellement relancés

| Contrôle | Réussis | Échoués finaux | Ignorés |
| --- | ---: | ---: | ---: |
| Frontend Node | 97 | 0 | 0 |
| Backend Maven, intégrations PostgreSQL comprises | 169 | 0 | 0 |
| Groupes de parcours navigateur historiques rejoués | 31 | 0 | 0 |
| Groupes nouveaux, refonte premium + Ciqual réel | 7 | 0 | 0 |
| Photos, 30 cartes + 30 fiches × 3 largeurs | 180 | 0 | 0 |
| Références USDA SR28 | 54 références / 216 valeurs | 0 | 0 |
| Référence Anses Ciqual | 1 référence / 4 valeurs | 0 | 0 |

Lint sans avertissement ; build Vite réussi. La galerie comparative a également été ouverte dans Chromium : **26 images de comparaison chargées**, aucune image cassée.

Les sept nouveaux groupes comprennent `premium` (6) et `ciqual` (1). Le dernier vérifie la recette au fromage blanc, ses quatre macros complètes et 164,625 kcal serveur pour une portion consommée après F5.

Les 31 groupes regroupent `functional` (13), `additional` (6), `six-recipes` (5), `photos` (3) et `edges` (4). Les 180 contrôles photo sont inclus dans les trois groupes `photos`, pas 180 parcours supplémentaires.

Parcours réels React → Spring Boot → PostgreSQL : ajout/modification/suppression confirmée, dates, portions, quatre macros, recherche/catégories/assistant ingrédients, favoris/F5/reconnexion, recettes personnelles et photos privées, objectifs/configuration/désactivation, historique sept jours, zéro/inconnu/jour vide, confidentialité entre deux comptes. Les nouvelles interactions couvrent les tuiles, portions et étapes de fiche, curseurs et aperçu, modales et réduction des animations.

**49 contrôles d’interface** : sept interfaces à **320, 375, 390, 768, 1024, 1440 et 1920 px**. Aucun débordement horizontal Nutrition ni contrôle hors écran observé avec le menu global replié à 768 px. Contrôles d’accessibilité ciblés, sans prétendre à une certification WCAG exhaustive.

Les erreurs intentionnelles (401/403/404/400, puis lecture 503 simulée et réessai) sont distinguées des erreurs inattendues. Aucune erreur JavaScript ou API inattendue observée dans les parcours concluants. Un test ancien attendait l’identifiant du fromage blanc non précisé : il a été adapté à la nouvelle référence explicite, sans supprimer le contrôle de valeurs inconnues.

Une relance tardive des captures a rencontré un délai de connexion local ; le backend signalait une pause de thread/horloge Hikari. La relance et le contrôle final de connexion ont ensuite réussi. Cet incident transitoire est distinct des résultats fonctionnels finaux ; aucun correctif des API ou de l’authentification n’a été introduit.

## Limite restante

**Navigation générale, préexistante, gravité modérée à 768 px** : le CSS partagé réserve une colonne de 76 px mais la sidebar ouverte conserve 194 px de largeur et recouvre une partie du contenu. Ce fichier et cette sidebar sont hors périmètre : aucun correctif global ni contournement dans les styles Nutrition. Replier le menu avec son bouton existant permet les parcours ; l’ouverture par clavier reste possible. Une correction par le propriétaire du composant partagé nécessitera une autorisation séparée.

Les photographies et leurs petits éléments décoratifs validés sont conservés, sans ajouter ces éléments aux ingrédients. L’ancien fromage blanc non précisé reste volontairement inconnu ; la nouvelle référence à 3 % est complète. Aucun défaut fonctionnel Nutrition restant identifié par les contrôles exécutés.

## Preuves et validation manuelle

- Application isolée : <http://127.0.0.1:5174/#nutrition?date=2026-12-07>.
- Galerie maquettes / avant / après : `C:\Users\merie\Desktop\TPM1\Fitness_Franchise-integration-sprint3\.tmp\nutrition-premium\galerie-comparative.html`.
- Galerie des 30 photos inchangées : `.tmp/nutrition-cloture/galerie-30.html`.
- Captures finales : `.tmp/nutrition-premium/captures/` ; vues incluant la navigation : `vue-ensemble-1440.png` et `vue-ensemble-390.png`.
- Comptes fictifs A/B et mot de passe de test : `.tmp/nutrition-premium/COMPTES-VALIDATION.txt`, à conserver hors Git.
- Logs et résultats : `.tmp/nutrition-premium/*-results.json`, `frontend-tests.log`, `backend.log`, `lint.log`, `build.log`.
- [Commandes Windows et scénario manuel](demarrage-windows.md).

Les captures « avant » viennent de `.tmp/nutrition-cloture/captures/`, avant cette refonte. Les données de comptes fictifs peuvent différer. Pour les cartes privées, aucune capture strictement comparable de l’état précédent n’existe : la galerie le signale au lieu de fabriquer une image « avant ».

## Migration et livraison

Sur une base disposant déjà du socle Nutrition, ordre des compléments :

1. `extend_personal_recipe_metadata.sql`
2. `add_nutrition_favorites.sql`
3. `add_nutrition_goals.sql`
4. `seed_food_catalog_recipes.sql`
5. `seed_food_catalog_drinks_snacks.sql`
6. **`seed_food_catalog_ciqual.sql`**, seul nouveau script de cette refonte.

Le dernier script a été exécuté deux fois uniquement sur `health_test`, port **55433**. La base habituelle n’a pas été modifiée. Dans pgAdmin, après validation et sauvegarde, sélectionner la base voulue, ouvrir Query Tool avec le propriétaire du schéma puis exécuter les scripts réellement manquants dans cet ordre. Si les cinq premiers compléments sont déjà installés, seul le sixième est nécessaire.

Liste exacte de cette mission : [fichiers-refonte.txt](fichiers-refonte.txt). Liste cumulée Nutrition : [fichiers-modifies.txt](fichiers-modifies.txt). Aucun ajout global à l’index. Propositions de commits à relire ultérieurement : `style(nutrition): refonte éditoriale et parcours responsive`, `data(nutrition): référence Ciqual explicite pour le fromage blanc`, `docs(nutrition): validation et galerie comparative`.

Le module est prêt pour la **validation manuelle Nutrition**, avec la limite partagée tablette explicitée. Aucune livraison Git ou migration définitive n’est effectuée.
