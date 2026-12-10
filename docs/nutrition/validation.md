# Validation Nutrition — état final après refonte

**Complément cohérence visuelle :** voir [audit des effets existants et parcours intermodules](coherence-visuelle.md). Ajustements locaux Nutrition, 99 tests frontend et 7 groupes navigateur visuels réussis, sans modifier les pages de l’équipe.

7 décembre 2026 · `integration/meriem-sprint3-20261205` · dossier `Fitness_Franchise-integration-sprint3`.

Le [complément catégories](categories.md) documente la dernière étape : sous-totaux consommés, quatre catégories de journal et six filtres combinés. Aucune migration nécessaire.

Le [rapport complet de refonte](refonte-premium.md) fait foi pour l’état actuel. Il remplace la clôture technique antérieure : le code Nutrition a été refondu depuis, les photographies validées sont conservées et la référence explicite du fromage blanc est complétée par Ciqual.

| Contrôle final | Résultat |
| --- | --- |
| Frontend | 99 réussis, 0 échec, 0 ignoré |
| Backend et PostgreSQL isolé | 169 réussis lors de la refonte ; 27 tests Nutrition relancés pour les catégories, 0 échec, 0 ignoré |
| Parcours navigateur | 38 groupes de la refonte + 6 catégories = 44 réussis cumulés |
| Photographies | 180 chargements carte/fiche vérifiés |
| Responsive Nutrition | 49 combinaisons : 7 interfaces × 7 largeurs |
| Lint / build | Réussis, aucun avertissement de lint |
| Sources | 54 références USDA / 216 valeurs + Ciqual 19646 / 4 valeurs |
| Galerie comparative | 26 images chargées dans Chromium, aucune cassée |
| Git | Index inchangé ; aucun commit, push ou merge |
| Données habituelles | Aucune migration ni modification |

Fonctionnalités réellement vérifiées : journal CRUD et confirmation, dates et F5, quatre macros, portions préparées/consommées, historiques conservés, recherche et catégories, 30 recettes/photos, favoris persistants, recettes privées et photographies, objectifs volontaires et désactivation, sept jours et tableau accessible, reconnexion et confidentialité entre deux adhérents.

Nouvelles interactions : tuiles des catégories et compteurs réels, fiche recalculée selon les portions, cases d’ingrédients et étapes locales, objectifs avec curseurs synchronisés et graphique 4/4/9, dialogues clavier et restauration du focus, réduction des animations. Le serveur reste autoritaire.

Valeur de contrôle : **579 kcal pour deux portions préparées et une consommée donnent 289,5 kcal au bilan** après enregistrement et F5. Le fromage blanc Ciqual explicite donne une recette complète, sans remplacer le générique historique inconnu.

**Limite partagée préexistante à 768 px** : sidebar ouverte de 194 px pour une colonne de 76 px. Le menu a été replié pour les contrôles Nutrition à cette largeur ; aucun correctif de navigation hors périmètre. Voir le rapport pour les différences par maquette. Les contrôles d’accessibilité sont ciblés et ne constituent pas une certification complète.

- [Guide Windows et scénario de validation](demarrage-windows.md)
- [Source et migration Ciqual](sources-ciqual.md)
- [Fichiers de cette refonte](fichiers-refonte.txt)
- Galerie : `.tmp/nutrition-premium/galerie-comparative.html`
- Preuves : `.tmp/nutrition-premium/`, journaux, JSON et captures.
- Preuves historiques avant refonte conservées : `.tmp/nutrition-cloture/`.

Application laissée accessible : <http://127.0.0.1:5174/#nutrition?date=2026-12-07>. Comptes fictifs locaux : `.tmp/nutrition-premium/COMPTES-VALIDATION.txt`. Aucune donnée personnelle nécessaire. Attente de la validation manuelle de Meriem avant intégration Git ou migration définitive.
