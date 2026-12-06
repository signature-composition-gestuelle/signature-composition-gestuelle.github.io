# Démarrer

Installer la chaîne, ouvrir le patch, faire un premier essai.

## Ce qu'il faut

- **TouchDesigner** 2025 (build testé : 2025.33230, macOS).
- **Le plugin MediaPipe** de Torin Blankensmith et Dom Scott : [mediapipe-touchdesigner](https://github.com/torinmb/mediapipe-touchdesigner). Version utilisée : 0.4.3. Il n'est pas inclus ici : le télécharger (release.zip) et indiquer le chemin du fichier `MediaPipe.tox` dans le composant MediaPipe du patch.
- **Max 9**, avec [FluCoMa](https://www.flucoma.org) pour la reconnaissance de postures.
- **Une source vidéo** : une caméra par NDI (NDI Virtual Input), en 1280 × 720, ou une vidéo de session rejouée dans le patch.

## Premier essai

1. Ouvrir le `.toe` dans TouchDesigner.
2. Choisir la source : la caméra NDI, ou un fichier dans `moviefilein1` (chaîne de rejeu vers `ndiout1`, « TD2 »).
3. Vérifier que MediaPipe voit le corps et les mains (vue `mpView`).
4. Dans Max, ouvrir un `[udpreceive 10301]` et regarder ce qui arrive : `/body`, `/head`, `/hands`…
5. Calibrer la tête (script 05, bouton Calibrer) et le repos (script 12, « Calibrer le repos »).

## Les ports

| Port | Dans le patch | Contenu |
|---|---|---|
| 10301 | `oscout2` | tous les scripts récents |
| 10004 | `oscout3` | mains ouvertes / fermées (07), frappes du bras v1 |
| 10101 | `oscout1` | ancienne chaîne, à ne plus utiliser |
| 10303 | `oscin2` | retour de Max vers TouchDesigner (`/text`…) |

Le détail de chaque message est dans la [référence OSC](../osc/index.html).

## Installer un script

Coller le fichier `.py` dans le DAT de callbacks d'un Script CHOP, puis **Setup Parameters** (page Script du panneau). Choisir l'OSC Out DAT dans la page OSC du panneau : après Setup Parameters, rechoisir `oscout2`.

Setup Parameters remet les valeurs par défaut : noter d'abord ses réglages.

Ajouter un **CHOP Execute** (Value Change activé) qui surveille le script : sans lui, un script dont le viewer n'est pas affiché ne calcule plus et n'envoie plus rien.
