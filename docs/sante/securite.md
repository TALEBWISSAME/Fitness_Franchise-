# Sécurité et limites du partage Santé

- Identité de l’adhérent et du coach issue de la session ; rôles relus via `AccountStore` à chaque opération. L’inscription globale et ses règles ne sont pas modifiées.
- Dossier personnel réservé à `MEMBER`. Autre rôle : 403. Entrée étrangère : 404. Le coach ne dispose d’aucune route de modification d’un dossier d’adhérent.
- Vérification du rattachement courant, du rôle du destinataire, de la propriété de chaque entrée et du consentement précis côté serveur. Les identifiants transmis par React ne suffisent jamais à autoriser un accès.
- Permissions privées par défaut, activations séparées et confirmation d’une transmission médicale complète, notes/dates incluses. Une mesure ou entrée réellement modifiée redevient privée ; un enregistrement numériquement identique ne révoque pas inutilement une mesure.
- IMC transmis seulement lorsque taille et poids sont tous deux autorisés et renseignés. Aucun diagnostic ni classement médical n’est ajouté.
- Suppression d’entrée : autorisations supprimées en cascade. Changement/rupture : suppression persistante des consentements. Retour vers un ancien coach : aucune réactivation.
- Session/CSRF et CORS existants réutilisés ; aucun changement de `WebConfig`. Les nouvelles écritures utilisent les routes Santé déjà autorisées et POST/PUT. Les requêtes coach sont GET uniquement.
- DTO spécifiques, filtrés avant sérialisation ; pas de masquage React utilisé comme protection. Aucun détail alimentaire, photographie privée, favori ou recette personnelle n’est transmis.
- Réponses de partage sans stockage HTTP (`no-store`). Le composant coach efface son résultat après un refus lors d’une nouvelle lecture. Une donnée déjà reçue avant révocation ne peut pas être retirée de la mémoire de son destinataire.
- Aucune journalisation de contenu médical ajoutée. Messages d’erreur métier génériques ; pas de diagnostic ni de détails d’un autre compte. Le backend isolé est lancé avec `spring.jpa.show-sql=false` ; aucun réglage global du projet n’a été modifié.
- Pas de RLS ajoutée : comme dans l’architecture existante, les services applicatifs protègent les accès d’un rôle PostgreSQL commun. Le propriétaire du schéma reste une autorité de confiance ; le compte applicatif normal ne doit pas pouvoir désactiver le trigger ni modifier le schéma.

Les transactions verrouillent le rattachement avant les consentements. Les tests PostgreSQL couvrent le changement concurrent d’un coach face à une activation périmée, ainsi qu’une révocation face à une lecture en cours. Aucun accès de la requête suivante n’est maintenu après validation de la révocation.

Les essais utilisent exclusivement `health_test` sur localhost:55433, deux membres et deux coachs fictifs. L’activation du trigger sur cette base a reçu une autorisation spécifique ; elle ne vaut pas autorisation pour la base habituelle ou celle de l’équipe.
