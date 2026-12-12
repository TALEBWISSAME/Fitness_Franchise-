# Fitness Franchise — préparation orale

**Équipe :** Wissame Taleb, Lamia, Meriem Takdjerad  
**Université d’Avignon · M1 Informatique**  
**Durée cible : 9 min, démonstration incluse.** Garder environ une minute de marge sous la limite de 10 minutes.

## Répartition et chronométrage

| Temps | Diapo | Intervenant·e | Durée |
|---|---:|---|---:|
| 00:00 | 1 | Wissame | 0:20 |
| 00:20 | 2 | Wissame | 0:55 |
| 01:15 | 3 | Wissame | 0:40 |
| 01:55 | 4 | Lamia | 0:50 |
| 02:45 | 5 | Meriem | 1:00 |
| 03:45 | 6 | Wissame, Lamia, Meriem | 1:30 |
| 05:15 | 7 | Meriem puis Wissame | 1:00 |
| 06:15 | 8 | Wissame | 0:35 |
| 06:50 | Démo | Toute l’équipe | 2:00 |
| 08:50 | Questions / marge | Toute l’équipe | 1:10 |

Les diapositives utilisent les captures d’interface comme illustrations. Les captures d’administration proviennent d’une base de test et affichent des chiffres fictifs. Ne les présentez pas comme des statistiques réelles de la franchise.

## Discours et transitions

### Diapositive 1 — Wissame · 20 s

« Bonjour. Nous vous présentons Fitness Franchise, notre application de suivi sportif développée à l’Université d’Avignon. Nous allons expliquer comment le produit a grandi en trois sprints, puis vous montrer les espaces réunis dans une seule application. »

**Transition :** « Nous avons commencé par organiser le travail autour d’incréments démontrables. »

### Diapositive 2 — Wissame · 55 s

« Notre démarche suit Scrum : nous avons posé un objectif par sprint, découpé le besoin dans le Product Backlog, puis préparé un Sprint Goal et un incrément à revoir avec le Product Owner. Le Sprint 1 établit la base technique. Le Sprint 2 apporte le suivi personnel. Le Sprint 3 réunit les espaces administration, coaching, santé et nutrition. Wissame a pris en charge les comptes et la sécurité, Lamia le socle de données et le coaching, et Meriem l’interface et les modules d’accompagnement. Les branches Git ont permis de travailler en parallèle avant une intégration sur une branche dédiée. »

**Transition :** « Cette organisation s’appuie sur une architecture unique, partagée par les fonctionnalités. »

### Diapositive 3 — Wissame · 40 s

« Le navigateur utilise React et Vite. Il envoie ses requêtes à l’API REST Spring Boot. Le backend authentifie le compte, applique les droits et accède à PostgreSQL. Pour les écritures, l’interface utilise une session et une protection CSRF. Le simulateur Python emprunte lui aussi le parcours d’API authentifié. Cette séparation nous a permis d’ajouter des modules sans déplacer les règles d’accès dans l’interface uniquement. »

**Transition vers Lamia :** « Lamia revient au premier incrément, celui qui nous a permis de valider le flux. »

### Diapositive 4 — Lamia · 50 s

« Le Sprint 1 part d’un dépôt encore vierge. L’objectif est de faire circuler une activité de bout en bout : le simulateur produit les données, l’API les reçoit, Spring Boot les traite et PostgreSQL les conserve. Ce choix réduit le périmètre initial, mais nous donne une base vérifiable pour les futurs sprints. C’est le fil conducteur du projet : livrer un chemin fonctionnel avant d’ajouter les écrans et les règles plus riches. »

**Transition vers Meriem :** « À partir de ce flux, nous avons construit l’expérience quotidienne de l’adhérent. »

### Diapositive 5 — Meriem · 60 s

« Au Sprint 2, l’adhérent dispose d’un compte et d’un espace personnel. Il retrouve ses séances, filtre par période ou équipement, et compare son rythme sur un graphique hebdomadaire. L’objectif de fréquence apporte une mesure simple de régularité. Le simulateur utilise les mêmes routes que l’application. Dans le rapport de sprint, l’équipe consigne une séance de tapis de 16 minutes et 2,74 kilomètres, acceptée par l’API puis vérifiée dans PostgreSQL. La capture montre un compte fictif de documentation. »

**Transition :** « Le Sprint 3 ajoute ensuite les fonctions par rôle et relie les contributions de chacune. »

### Diapositive 6 — 90 s, 30 s chacune

**Wissame · administration**  
« La partie administration gère les comptes adhérents et coachs, les rôles, les blocages, les attributions et les machines. Les autorisations sont revérifiées par l’API. Un blocage ou un changement d’attribution modifie l’accès réel aux données. La capture est issue d’un jeu de test. »

**Lamia · coaching**  
« L’espace coach liste les adhérents qui lui sont attribués. Le coach crée un programme daté avec des exercices et des objectifs. L’adhérent enregistre ses résultats; le calendrier et les courbes s’appuient sur les dates et valeurs persistées. Un autre coach ne peut pas consulter le dossier hors attribution. »

**Meriem · accompagnement**  
« L’adhérent gère son dossier de santé et choisit les informations partageables. Le coach ne voit que les éléments autorisés. La nutrition rassemble le journal des repas, les apports et les recettes. Les badges suivent les règles métier des séances confirmées. Nous avons intégré ces parcours aux espaces existants. »

**Transition :** « L’intégration n’était complète que si les routes, les droits et les données restaient cohérents. »

### Diapositive 7 — Meriem 35 s, Wissame 25 s · 60 s

**Meriem :** « Nous avons raccordé les pages et les services, puis vérifié que les changements de compte ou d’adhérent ne réaffichent pas une ancienne fiche. Les parcours sensibles vérifient l’identité et les autorisations côté serveur. Les migrations ont été examinées sur des copies isolées pour préserver les données de l’environnement principal. »

**Wissame :** « Le rapport d’intégration du 8 décembre recense 101 tests frontend et 186 tests backend réussis. Ces résultats correspondent aux suites et environnements décrits dans le rapport; ils ne mesurent pas la couverture totale. Avant la soutenance, nous devons rejouer la réception Gmail après le dernier redémarrage du backend. »

**Transition :** « Nous terminons avec le simulateur, puis nous vous montrons le parcours entre les trois rôles. »

### Diapositive 8 — Wissame · 35 s

« L’espace administrateur dispose d’un scénario temporel de 30 jours. Ses indicateurs proviennent du moteur backend et montrent les séances, repas, badges et usages des machines générés par ce scénario. La remise à zéro vise les enregistrements tracés par le simulateur. Une limite reste à annoncer clairement : la consommation de calories par minute et son algorithme ne sont pas développés; les données et la méthode doivent d’abord être définies. Nous passons maintenant à la démonstration. »

## Scénario de démonstration — 2 minutes

Préparer avant l’oral : backend et frontend démarrés; trois comptes de démonstration fonctionnels; sessions ouvertes dans des profils de navigateur distincts; attribution et programme déjà enregistrés; simulateur sur un scénario prêt; onglets placés sur les pages indiquées. Ne pas saisir de mot de passe pendant les deux minutes. Ne pas modifier le scénario si cela risque d’écrire dans les données initiales.

| Temps | Action | Ce qu’il faut dire |
|---|---|---|
| 00:00–00:30 · Admin | Ouvrir le tableau de bord, les attributions et le catalogue machine. | « L’administrateur prépare les ressources et relie l’adhérent au coach. » |
| 00:30–01:05 · Coach | Ouvrir la liste attribuée, un programme, le calendrier et une performance. | « Le coach ne voit que les personnes rattachées à son compte. » |
| 01:05–01:40 · Adhérent | Montrer un résultat d’exercice, le réglage de partage santé sans ouvrir de données médicales personnelles, le journal nutritionnel et un badge. | « L’adhérent suit son programme et choisit ce qu’il partage. » |
| 01:40–02:00 · Admin | Montrer la vue globale du scénario de 30 jours et ses quatre indicateurs. | « Les courbes reflètent les événements enregistrés par le simulateur. » |

**Si la démonstration ralentit :** conserver l’admin, le programme coach et la vue de simulation. Santé/Nutrition/Badge sont présentés en une seule vue adhérent. La confirmation d’adresse e-mail est un parcours optionnel hors des deux minutes. Ne pas ouvrir Gmail si le test final de réception n’a pas été rejoué.

## Réponses aux questions probables

- **Pourquoi les rôles sont-ils contrôlés au backend ?** Masquer un bouton dans React ne protège pas une route API. Spring vérifie la session, le rôle et la relation d’attribution au moment de la requête.
- **Comment protégez-vous les données médicales ?** Le coach ne les consulte qu’après vérification de l’attribution et des choix de partage par catégorie. La nutrition reste une donnée personnelle de l’adhérent.
- **Le simulateur de tapis estime-t-il les calories par minute ?** Non. Le projet calcule les apports nutritionnels des repas, mais le calcul de dépense d’effort par minute n’est pas livré. Il faut définir une méthode, ses entrées et ses limites avant de l’implémenter.
- **Comment avez-vous intégré les travaux ?** Par branches Git et branche d’intégration. Les conflits concernaient des points de jonction comme la navigation, le profil, les routes et les entités; l’équipe les a harmonisés en conservant les modules de chaque membre.
- **Les chiffres des captures sont-ils ceux de la salle ?** Non. Les captures admin proviennent de bases de test; elles illustrent le fonctionnement de l’écran.

## Sources de contenu et limites

- `docs/sprints/sprint1.md` — objectif et répartition du premier sprint. Le fichier ne contient pas de bilan quantifié final.
- `docs/Documentation Sprint 2.md` et `docs/Rapport de réalisation Sprint 2.md` — incrément adhérent, capture du jeu fictif et séance rapportée, résultats et limites.
- `docs/sprints/SPRINT 03 - Lamia.md` et `docs/sprints/sprint03` — coaching, objectifs Sprint 3 et règles d’attribution.
- `docs/pr/integration-finale-20261208.md` — modules intégrés, protections et décompte de tests du rapport.
- `docs/product/catalogue-fonctionnalites.md` — calories d’effort reportées, méthode non validée.
- Captures utilisées : `captures/tache-7/01-dashboard-admin-edge.png`, `captures/tache-10/01-attributions-edge.png`, `captures/tache-11/02-creation-machine-edge.png`, `docs/assets/sprint2/10-graphique.png`, et `frontend/public/images/fitness-premium/gym-interior.png` (illustration de l’application).

**À valider juste avant la présentation :** réception réelle du courriel Gmail après redémarrage du backend, puis clic sur le lien. Le code confirme les nouveaux adhérents avant connexion, mais l’envoi Gmail n’a pas été revalidé après la dernière correction dans cette session.
