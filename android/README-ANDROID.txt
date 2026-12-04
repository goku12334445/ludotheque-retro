LUDOTHÈQUE RÉTRO — APPLICATION ANDROID AUTONOME
==============================================

Ce dossier contient un projet Android Studio prêt à compiler.
L'application embarque tout le site (HTML/CSS/JS, photos, musiques, polices)
et fonctionne sans le serveur Python et sans Internet.

1. INSTALLER ANDROID STUDIO
   https://developer.android.com/studio
   Au premier lancement, laisse-le télécharger le SDK Android (environ 1 Go).

2. OUVRIR LE PROJET
   Android Studio > Open > choisis le dossier « android » (pas le dossier parent).
   Accepte les téléchargements Gradle/AGP proposés.

3. COMPILER L'APK
   Menu Build > Build Bundle(s) / APK(s) > Build APK(s).
   L'APK est créé ici :
   android/app/build/outputs/apk/debug/app-debug.apk

   Pour un APK signé (installation durable) :
   Build > Generate Signed Bundle / APK > APK, puis crée une clé.

4. CE QUE FAIT L'APPLICATION
   - Sert le site depuis un mini-serveur local (127.0.0.1) : photos, vidéos,
     musiques et polices fonctionnent hors-ligne.
   - Vérifie les mises à jour sur GitHub à l'ouverture quand Internet est
     disponible. L'installation est toujours confirmée par Android; le système
     peut demander l'autorisation d'installer depuis cette application.
   - Enregistre les jeux ajoutés/modifiés et les photos dans le stockage de
     l'application (IndexedDB).
   - Bouton « Synchroniser » :
       * Recevoir : scanne la photo d'un QR affiché sur le PC ou un autre
         téléphone, colle son lien, ou importe un fichier .json. Seuls les jeux
         manquants ou plus récents sont ajoutés, avec leurs photos.
       * Partager : sur le PC, affiche le QR du serveur. Sur le téléphone,
         « Partager » affiche un QR que le PC ou un autre téléphone peut
         scanner. Le lien affiché peut aussi être copié.
       * Le téléphone et l'autre appareil doivent être sur le même Wi-Fi.
         Le QR expire après une heure ; rouvre « Partager » pour le recréer.

5. IMPORTANT
   - Sur le PC, clique sur « Synchroniser » > « Afficher le QR » avant de
     scanner : le PC et le téléphone doivent être sur le même Wi-Fi.
   - Les fichiers du site sont recopiés automatiquement dans l'APK à chaque
     compilation (tâche Gradle syncWebAssets). Modifie le site à la racine,
     puis recompile : pas de copie manuelle.
   - La première compilation peut être longue (téléchargement du SDK).

6. SI LA COMPILATION ÉCHOUE
   - Utilise le JDK fourni par Android Studio (JBR 17 ou 21). Un Java 25
     installé sur le PC ne convient pas : dans Android Studio,
     File > Settings > Build, Execution, Deployment > Build Tools > Gradle,
     règle « Gradle JDK » sur « Embedded JDK ».
   - Vérifie que le SDK Android 35 est installé (SDK Manager).
   - En ligne de commande, depuis le dossier android :
       gradlew.bat assembleDebug
     (avec JAVA_HOME pointant vers le JDK 17/21 d'Android Studio).

