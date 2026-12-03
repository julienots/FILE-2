# Super Essence Studio : Gloupi

Jeu de fusion de gouttes, en portrait, hors ligne, avec 6 pouvoirs, des combos, le mode Fièvre et un défi du jour.

- `jeu/` : le jeu (HTML, canvas, JavaScript sans dépendance). Pour le tester sur ordinateur : `cd jeu && python3 -m http.server`, puis ouvrir http://localhost:8000.
- `android/` : l'enveloppe Android (WebView plein écran). `bash android/construire.sh` produit l'APK (outils : `apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23`).
- `release/Gloupi-1.1.0.apk` : l'APK signé avec une clé de test.
- `preview/` : la fiche concept et la maquette validées.

## Logo du studio
Déposer `super-essence-mot.png` et `super-essence-point.png` dans `jeu/assets/`, passer `LOGO_DISPONIBLE` à `true` dans `jeu/js/config.js`, puis reconstruire l'APK. En attendant, l'intro est sautée.
