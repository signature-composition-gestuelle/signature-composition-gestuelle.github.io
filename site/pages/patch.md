# Le patch

Le patch TouchDesigner, et les patchs Max qui jouent avec ce qu'il envoie.

## Les zones du patch

| Zone | Contenu |
|---|---|
| Entrée vidéo | NDI (caméra) ou rejeu d'une session (`moviefilein` → `ndiout` « TD2 ») |
| MediaPipe | plugin de Torin Blankensmith, sorties `pose_results` et `hand_results` |
| Corps | 01 + `filter9`, 02, 03, 12 |
| Tête | 05 |
| Mains | 07 (+ `script_envoie_vers_oscout3`), 08 |
| Gestes | 09, 10 et 14 (tracés et leur reconnaissance), 11, frappes du bras v1 et leur visualisation |
| Points | 15 (tous les points du corps et des mains, pour d'autres logiciels) |
| OSC | `oscout2` (10301), `oscout3` (10004), `oscout1` (10101) |
| Retour Max → TD | `oscin2` (10303) → `table1` → `text5` |
| Outils | `mp_rate` (cadence de MediaPipe), tables de contrôle |

## Patchs Max

| Patch | Ce qu'il fait | Reçoit | Télécharger |
|---|---|---|---|
| [vimu-sampler](vimu-sampler/index.html) | chaque main joue un son avec sa rotation : trois modes, banque de sons, presets ; version mono, ou version à grilles de sons placées devant soi ([référence](vimu-sampler/reference/index.html)) | `/vimu/<capteur>` ([11](../scripts/11-virtual-imu/index.html)), `/body3d/feat` ([03](../scripts/03-body3d-feat/index.html), grilles) | [vimu-sampler.zip](../telechargements/vimu-sampler.zip) |
| [interface des paramètres](../interface/index.html) (`max/td-params`) | régler les scripts TouchDesigner depuis Max, presets, mode concert | le pont `00_bridge.py` (ports 10305 / 10306) | [td-params.zip](../telechargements/td-params.zip) |

Chaque archive contient un dossier à décompresser où l'on veut : garder tous ses fichiers ensemble, puis ouvrir le patch depuis ce dossier.
