# Mise à jour — Ludothèque rétro 1.3.6

Date : 04/12/2026
APK : `LudothequeRetro-debug.apk`

## À lire avant d’installer

- Ouvre l’ancienne version et fais **Partager → Exporter un fichier** avant de mettre à jour.
- Installe la 1.3.6 **par-dessus** l'ancienne version. Ne désinstalle pas l'application si tu veux conserver tes fiches.
- La 1.1 avait déjà corrigé le port fixe `45678` et la sauvegarde native. Les données perdues avant la 1.1 ne sont toujours pas récupérées automatiquement.
- La recherche en ligne utilise Internet et n’envoie le titre du jeu que lorsque tu appuies sur **Chercher en ligne**.

## Nouveautés 1.2

- **Dock mobile** : Accueil, Chercher, ajout central, Sync et Plus. La barre du haut est allégée sur téléphone.
- **Feuille Plus** : ajout d’un jeu ou d’une console, synchronisation, musique, son d’intro, téléphone, dossier et export.
- **Filtres et tri** en feuille plein écran : console, état, notice, tri, puis « Voir N jeux ».
- **Recherche améliorée** : bouton d’effacement et filtre actif visible.
- **Garde anti-perte** : une fiche modifiée demande confirmation avant de fermer sans enregistrer.
- **Recherche en ligne par titre** : Wikipédia fournit la description ; une clé RAWG optionnelle ajoute la note et les plateformes. La fiche reste modifiable avant enregistrement.
- **Console détectée** : PlayStation 5, Switch, Xbox, Game Boy, Mega Drive, etc.
- **Clé RAWG** enregistrée localement dans Plus → Données en ligne ; elle n’est pas incluse dans les sauvegardes.
- **Détourage mobile plus rapide** : la réparation des pixels manquants ne rescane plus toute l’image à chaque étape. Les fonds trop texturés sont refusés pour conserver la photo originale plutôt que produire un détourage trompeur.
- **Formulaire mobile amélioré** : plein écran, commandes plus faciles à toucher, bouton d’enregistrement accessible en bas et marges adaptées aux encoches.
- **Lecteur de codes-barres retiré** : il dépendait d’une API caméra indisponible sur beaucoup de navigateurs. Le scan QR de synchronisation reste disponible.
- **Android** : la caméra reste disponible pour prendre une photo ; la recherche en ligne par titre est conservée.

## Nouveautés 1.3.1

- **Médias des consoles hors ligne** : l'APK inclut maintenant les photos des consoles et leurs vidéos de démarrage. Elles sont disponibles dès l'installation, sans téléchargement initial.
- Les données personnelles de la collection et les photos des jeux ne sont pas incluses dans l'APK.

## Nouveautés 1.3.2

- **Photos des consoles après mise à jour** : nouvelle adresse de cache pour les images intégrées et interdiction de mettre en cache les réponses d'erreur, afin d'éviter que d'anciennes images introuvables restent affichées après l'installation.

## Nouveautés 1.3.3

- **Synchronisation des photos** : l'export inclut maintenant aussi les photos locales qui ne sont pas dans IndexedDB, notamment les anciennes photos encore accessibles dans les fichiers de l'application.
- **Réparation à l'import** : une photo reçue peut être ajoutée même si la fiche existe déjà sur l'appareil, lorsque sa photo locale est introuvable.
- Si une photo source est réellement absente, l'écran de synchronisation le signale au lieu de l'ignorer silencieusement.

## Nouveautés 1.3.4

- **Protection des photos pendant la synchronisation** : une fiche reçue sans photo ne remplace plus une photo déjà présente et lisible sur le téléphone.
- **Avertissements plus clairs** : la réception précise si les photos manquent dans le partage et recommande de mettre à jour l'appareil qui envoie avant de refaire le QR.

## Nouveautés 1.3.5

- **Mise à jour intégrée** : l'application Android vérifie les versions disponibles sur GitHub à son ouverture et propose de télécharger puis d'installer la nouvelle version.
- Android demande toujours de confirmer l'installation. Selon les réglages du téléphone, il peut aussi demander d'autoriser Ludothèque rétro à installer des applications.

## Nouveautés 1.3.6

- **Détourage amélioré** : le fond tient mieux compte des variations radiales de lumière, pour éviter de découper un faux objet sur un fond dégradé.
- **Ajout de photos sur mobile** : les boutons caméra et galerie sont visibles sur les petits écrans, avec des conseils de prise de vue plus clairs.
- **Confidentialité Android renforcée** : l'APK n'embarque pas le catalogue personnel ni les images locales de jeux.
- **Relance fiable du détourage** : une opération annulée peut être relancée et les traitements concurrents sont évités.

## Rechercher une fiche en ligne

1. Ajoute un jeu et saisis son titre.
2. Appuie sur **Chercher en ligne**.
3. Vérifie les informations trouvées, puis enregistre la fiche.

Pour la note RAWG :
1. Va sur `https://rawg.io/apidocs` et crée une clé gratuite.
2. Dans l’application : **Plus → Données en ligne**.
3. Colle la clé et appuie sur **Enregistrer**.

Sans clé RAWG, la recherche par titre peut fournir une description Wikipédia. Les données trouvées restent modifiables avant l’enregistrement.

## Installation Android

1. Copier `LudothequeRetro-debug.apk` sur le téléphone.
2. Ouvrir le fichier et autoriser l’installation si Android le demande.
3. Lancer l’application et accepter l’accès à la caméra si tu veux prendre des photos de jeux.
4. Vérifier que les jeux sont toujours là après une fermeture complète.

## Synchroniser deux téléphones

1. Les deux téléphones doivent être sur le **même Wi-Fi**.
2. Sur le premier : **Synchroniser → Partager → Afficher le QR**.
3. Sur le second : **Synchroniser → Recevoir → Scanner un QR**.
4. Garder l’application ouverte pendant l’échange.
5. Le lien QR est valable **1 heure**.

## Version web

Remplacer les fichiers du site par ceux du projet, puis recharger la page. Le service worker passe en cache `v9` pour charger les nouveaux fichiers.

## Fichiers principaux modifiés

- `app.js`
- `detour.js`
- `index.html`
- `style.css`
- `sw.js`
- `android/app/build.gradle`

## Build

```powershell
cd android
.\gradlew.bat --console=plain assembleDebug
```

APK généré : `android/app/build/outputs/apk/debug/app-debug.apk`
