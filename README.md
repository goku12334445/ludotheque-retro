# Ludothèque rétro

Application web et Android pour cataloguer une collection de jeux rétro. Le
serveur local fonctionne avec Python 3, sans dépendance à installer. L'interface
peut aussi être installée sur Android et utilisée hors ligne.

## Lancer sur ordinateur

- Windows : double-cliquer sur `Lancer.bat`.
- macOS / Linux : exécuter `./lancer.sh` dans un terminal.

Le navigateur s'ouvre sur le serveur local. Les fiches et les photos sont
enregistrées sur l'ordinateur, dans `data/` et `images/`.

## Android

Ouvrir le dossier `android/` avec Android Studio, puis compiler avec
**Build > Build Bundle(s) / APK(s) > Build APK(s)**. Le script Gradle recopie
automatiquement les ressources web dans l'application. Plus d'informations :
[`android/README-ANDROID.txt`](android/README-ANDROID.txt).
Le catalogue personnel `data/catalogue.json` n'est pas embarqué dans l'APK :
chaque nouvelle installation Android démarre avec une collection vide.

## Vie privée

Le catalogue de jeux, ses sauvegardes, la corbeille et les photos personnelles
de jeux ne sont pas inclus dans Git. Ils restent sur l'appareil où l'application
est utilisée. Seules les photos des consoles (`data/consoles-img/`) et les
animations de démarrage (`images/boot-*.webm`) sont incluses pour que
l'application puisse les afficher hors ligne. L'APK compilé et les fichiers de
configuration Android locaux sont également exclus.

## Bibliothèques et médias

- `qrcode.js` : qrcode-generator, licence MIT (notice conservée dans le fichier).
- `jsQR.js` : projet cozmo/jsQR, licence Apache 2.0
  ([texte](LICENSES/Apache-2.0.txt)).
- Les polices embarquées viennent de Google Fonts et sont sous licence SIL OFL
  1.1 ; les notices de chaque famille sont dans `fonts/licenses/`.
- Les musiques dans `music/` sont sous licence CC0 ; les crédits et sources
  figurent dans [`music/CREDITS.txt`](music/CREDITS.txt).
