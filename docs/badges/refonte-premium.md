# Refonte et comparaison graphique

Les quatre maquettes de`docs/badges/maquettes/` ont été consultées individuellement avant développement.

| Maquette | Réalisation | Adaptations |
| --- | --- | --- |
| 01-mes-recompenses.png | Bannière sportive, trois indicateurs, prochain palier, progression et trois jalons, aperçu de collection | Uniquement trois trophées, compteurs cohérents avec les données réelles ; aucun palier illustratif ajouté |
| 02-ma-collection.png | FiltresTous/Obtenus/Àdébloquer avec compteurs, deux ordres de progression, cartes métalliques et états vides | Médailles SVG et symboles existants conservés, aucune nouvelle sidebar ; les états non vérifiés ne sont pas présentés comme une progression àzéro |
| 03-deblocage-desktop.png | Dialogue natif modal, halo et particules discrets, médaille réellement obtenue, condition, félicitations, boutons collection/continuer/fermeture | Les trois trophées observés ensemble sont présentés séquentiellement dans un seul dialogue ; la fermeture donne accès à leur collection |
| 04-deblocage-mobile.png | Dialogue ajusté à l’écran, actions empilées et médaille lisible | Conserve la navigation existante ; aucune fausse barre de téléphone ni nouvelle navigation n’est ajoutée |

Identité : #0B0D0E/#111516/#FF6500, blanc et finitions bronze/argent/or. Les symboles flamme/coupe/étoile et les silhouettes des trois médailles sont conservés. Les dégradés métalliques sont adaptés au palier. L’image sportive existante`/images/home-premium/hero.png` est réutilisée sans modification ; aucune ressource graphique générée ou remplacée.

Transitions courtes, apparition des rubriques, léger mouvement photographique, survol discret et progression native. Le dialogue possède un fond assombri, une fermetureÉchap et un focus natif contenu/restauré. Les mouvements et particules disparaissent en mode réduit ; le message reste lisible. Aucun son automatique.

Vérifications aux largeurs320/375/390/768/1024/1440/1920. À768px, le menu partagé ouvert peut recouvrir une partie du contenu ; sa commande de fermeture existante est utilisée sans modification globale. Les captures de composant cadrent Badges grâce à un style temporaire de capture, jamais ajouté au code du profil. Les captures de dialogue et d’application conservent le contexte réel.

Galerie : `.tmp/badges-finalisation/galerie-comparative.html`, avec références originales, captures réelles, démo explicitement étiquetée et preuve de production sans démo. Les trois captures de déblocage réel proviennent de terminaisons validées par Spring Boot/PostgreSQL ; les captures de démonstration sont distinguées.
