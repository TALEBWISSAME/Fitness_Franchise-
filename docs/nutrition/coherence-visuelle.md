# Cohérence visuelle et animations Nutrition

Audit et ajustements du 7 décembre 2026 dans `Fitness_Franchise-integration-sprint3`, branche `integration/meriem-sprint3-20261205`.

## Interfaces examinées en lecture seule

| Source existante | Constat réel | Réemploi dans Nutrition |
| --- | --- | --- |
| `App.jsx`, `PublicHomePage.jsx`, `FitnessPremiumHome.css` | L’accueil actif est `PublicHomePage`. Noir/orange, titres système Segoe UI, transitions de 180 ms, cartes élevées de 3 px, ombre orange légère et dégradés anthracite | Même orange principal et survol `#FF802D`, durées de 180 ms, profondeur discrète ; composition des neuf maquettes conservée |
| `HomePage.jsx` / `.css` | Ancien tableau de bord non utilisé comme accueil actuel : `IntersectionObserver`, apparition unique au défilement, clavier et réduction des animations, arrivée photographique de 900 ms | Approche reprise dans un hook local Nutrition, sans importer ce tableau de bord ni modifier son fichier |
| `ActivitiesPage.css` | Apparition des sections de 300–360 ms avec translation de 5 px, survols de 160–180 ms, accents SVG fins | Révélation Nutrition de 300 ms et déplacement de 6 px ; pas d’animation permanente |
| `ActivityDetailsModal.css` | Ouverture de dialogue de 240 ms, courbe `cubic-bezier(.2,.65,.3,1)`, translation de 7 px | Même convention pour les dialogues Nutrition existants |
| `EquipmentPage.css`, `FitnessPremiumEquipment.css` | Photographies cadrées, légers reliefs et mouvements ; lumière au pointeur dans certaines anciennes cartes | Survol photo limité à ×1,025, seulement avec pointeur fin ; pas de nouveau suivi de souris ou de lumière mobile |
| `PublicSiteChrome.jsx` | `SiteArrow`, SVG partagé de trait 1,6 | Composant importé tel quel dans l’action « Trouver une recette » ; fichier partagé inchangé |
| `ProfilePage.jsx` / `.css` | Boutons, composants de profil, icônes SVG de trait 1,7, palette et navigation déjà utilisées par Nutrition | Réemploi conservé ; aucune modification du profil, de la sidebar ou du design system |
| `package.json`, `design-system.css`, `index.css` | React et CSS natif, aucune bibliothèque d’animation tierce installée, réduction des animations globale déjà prévue | Aucune dépendance ajoutée ; réduction renforcée localement pour les états de révélation |

Le mécanisme de défilement de `HomePage.jsx` n’est donc pas présenté comme un effet de l’accueil actif. Les constats de code et le parcours réellement affiché sont distingués.

## Changements Nutrition uniquement

- Nouveau `hooks/useNutritionMotion.js` : un observateur natif par surface, révélé une fois, désinscription après apparition et nettoyage des écouteurs. Le conteneur de défilement est celui du profil. Un seuil nul évite de laisser invisibles les longues bibliothèques sur téléphone.
- Contenu visible par défaut sans `IntersectionObserver`. Le focus clavier révèle immédiatement sa section, sans animation qui masque les commandes. Un passage à `prefers-reduced-motion` rend toutes les sections visibles.
- Suppression de l’animation générique sur tous les enfants au profit des sections utiles ; pas de répétition à chaque retour du défilement.
- Photographie de bannière : entrée unique de 900 ms ; cartes : relief de 3 px et photo ×1,025 au survol fin ; dialogues : 240 ms. Pas de parallaxe ajoutée, pas de défilement forcé, pas de particules ni de bordure lumineuse permanente.
- Bouton principal aligné sur l’orange et le survol de l’accueil ; flèche commune et translation de 3 px. Les titres éditoriaux des maquettes Nutrition, les rayons, la disposition et les 30 photos validées sont conservés.

Aucune API, donnée, règle de calcul, catégorie ou fonctionnalité métier modifiée. Les pages des collègues ont uniquement été lues et parcourues.

## Vérification réelle dans Chromium

Parcours effectué par les boutons existants, sans simuler la navigation :

**Accueil → Mon espace / profil → Nutrition → bibliothèque / fiche → Mes séances → Nutrition → Catalogue → Accueil.**

Les données de la page Activités ont été attendues avant sa capture. Les propriétés calculées du bouton d’accueil (couleur, fond, police et cinq transitions de 180 ms) sont identiques avant/après le parcours. La navigation partagée n’a pas été modifiée.

Sept groupes de contrôles réussis : navigation intermodules, apparition unique au défilement, 30 cartes et dialogue clavier, retour aux autres modules, réduction des animations en cours de session, mobile 320/390 px et fonctionnement sans observateur. **Aucune erreur JavaScript ou HTTP, aucun appel d’écriture métier** pendant le parcours ; seules l’authentification initiale et les lectures nécessaires sont utilisées.

**99 tests frontend réussis**, aucun échec ni test ignoré. Lint sans avertissement et build réussis. Aucun test backend supplémentaire requis pour ces seuls changements visuels : son code et ses contrats sont inchangés ; les preuves précédentes sont conservées.

Captures : `.tmp/nutrition-coherence/captures/`. [Galerie locale](../../.tmp/nutrition-coherence/galerie.html). Résultats détaillés : `.tmp/nutrition-coherence/results.json`. État initial vérifiable : `baseline.json` et `avant/` dans le même dossier.

La limite préexistante de sidebar à 768 px, documentée dans le rapport de refonte, n’est pas corrigée ici : elle appartient à un fichier partagé. Les parcours intermodules ont été vérifiés à 1440 px, et Nutrition à 320/390 px. Les animations ne constituent pas une certification complète d’accessibilité.

## Fichiers

Code : `frontend/src/pages/NutritionPage.jsx`, `frontend/src/components/NutritionPremium.css`, nouveau `frontend/src/hooks/useNutritionMotion.js`. Documentation : ce rapport, README/validation Nutrition et listes de fichiers. Aucun fichier d’accueil, d’activités, d’équipements, de coaching, de santé, de badges ou de navigation modifié.

Les services isolés restent actifs sur **5174 / 8082 / 55433**. Aucune migration, aucun commit, push, merge ou ajout à l’index.
