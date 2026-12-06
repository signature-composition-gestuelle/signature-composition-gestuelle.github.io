# Interface

Régler les gestes depuis Max. Cette page explique l'écran, les gestes de base et les presets ; une page par script dit, réglage par réglage, ce que ça change dans votre jeu et quoi faire quand ça ne réagit pas comme prévu.

## En deux minutes

1. Dans TouchDesigner, le projet est ouvert et la caméra vous voit.
2. Dans Max, ouvrir `sig_tdparams.maxpat` ([télécharger td-params.zip](../telechargements/td-params.zip), puis ouvrir le patch depuis le dossier décompressé).
3. En haut à droite, le **voyant est vert** et l'on lit **OK** : tout est relié. Rouge ou « TD ABSENT » : TouchDesigner ne répond pas (voir [Si rien ne s'affiche](#si-rien-ne-saffiche)).
4. À gauche, cliquer sur un script (par exemple `head_ypr`, la tête), puis sur un onglet (Seuils).
5. Glisser sur une barre : le réglage change aussitôt dans TouchDesigner.
6. Content du résultat ? **SAUVER**, taper un nom, Entrée : c'est enregistré.

![L'interface](../images/interface/page-parametres.png){.shot}

À gauche les scripts, au centre les réglages de la page choisie, en bas les presets.
{.cap}

## Ce que montre l'écran

- **La liste des scripts**, à gauche : un script par geste (la tête, les frappes, les tracés…). Le petit carré allumé veut dire que le script envoie ses données ; éteint et « MUET », il est coupé. Un nom grisé n'a pas encore de réglages.
- **Les onglets**, en haut : les pages de réglages du script.
- **Une ligne par réglage** : son nom, une barre, la valeur, et un cadenas. Les deux petits points au-dessus et au-dessous de la barre marquent la valeur d'origine.
- **Un trait bleu** à gauche d'une ligne (ou sous un onglet, ou à droite d'un script) : la valeur n'est plus celle du preset rappelé.
- **En bas**, les messages de l'interface : ce qui vient d'être réglé, rappelé, ou ce qui ne va pas (en rouge).

## Les gestes de base

| Pour… | Faire |
|---|---|
| régler | cliquer ou glisser sur la barre |
| régler finement | Maj + glisser |
| revenir à la valeur d'origine | Alt + clic sur la ligne |
| taper une valeur exacte | double-clic sur la valeur, taper, Entrée |
| protéger un réglage | clic sur le cadenas (plein = protégé : ni la souris, ni les presets ne le changent) |
| couper un script | clic sur son petit carré, à gauche du nom (encore un clic pour le rétablir) |
| appuyer sur un bouton (Calibrer…) | clic sur APPUYER |

Certains réglages sont **protégés d'office** (cadenas plein) : ceux qui inversent gauche et droite, et les adresses. Les changer en cours de pièce brouillerait tout ; il faut ouvrir le cadenas pour y toucher.

## Les presets

Un preset garde des réglages pour les retrouver d'un clic.

- **Sauver** : choisir d'abord ce qu'on garde, **PAGE** (la page affichée), **SCRIPT** (tout le script) ou **TOUT** (tous les scripts), puis SAUVER, un nom, Entrée. C'est enregistré tout de suite, dans un fichier propre à la pièce (FICHIER, en bas à droite).
- **Rappeler** : cliquer sur le nom du preset, choisir dans la liste.
- **Numéroter** (pour le concert) : double-clic sur la case du numéro, taper un numéro, Entrée. `2.5` se range entre 2 et 3.
- **Annuler** un rappel : ANNULER.
- **VÉRIF.** (allumé) : après chaque rappel, l'interface vérifie que tout est bien arrivé et rattrape ce qui manque.

![Le menu des presets](../images/interface/menu-presets.png){.shot}

La liste des presets : numéro, nom, et à quoi ils s'appliquent. Ceux qui ne concernent pas la page affichée sont plus sombres.
{.cap}

## En concert

Le bouton **CONCERT** protège l'interface pendant le jeu : la souris ne change plus aucun réglage, et le preset en cours s'affiche en grand avec le suivant.

| Touche | Effet |
|---|---|
| un numéro puis Entrée | rappelle ce preset |
| Espace ou → | preset suivant |
| ← | preset précédent |
| Échap | annule le dernier rappel |

![Le mode concert](../images/interface/mode-concert.png){.shot}

En mode concert, le preset courant (3 · REF3) en grand dans l'en-tête.
{.cap}

## Piloter un réglage depuis Max

Un message suffit, envoyé à `[s to_sig_interface]` : le nom du script, le nom du réglage, la valeur.

```
[/head_ypr/yawon 0.4(            règle le seuil de la tête à 0,4
[/head_ypr/yawon ramp 0.7 2000(  y va en 2 secondes
[/head_ypr/calibrate(            appuie sur Calibrer
[/preset/recall 3(               rappelle le preset numéro 3
[/preset/next(                   preset suivant
 |
[s to_sig_interface]
```

Le nom exact de chaque réglage est donné sur la page de chaque script, à côté du réglage.

## Si rien ne s'affiche {#si-rien-ne-saffiche}

- **TD ABSENT, voyant rouge** : TouchDesigner n'est pas lancé, ou le pont n'y est pas actif. Le faire vérifier par la personne qui a installé le système.
- **INCOMPLET** en rouge : une partie de la liste s'est perdue en route. Cliquer **RELIRE**, en haut à droite.
- **Un réglage refuse de bouger** : son cadenas est fermé, ou le mode CONCERT est allumé.
- **Un seul patch à la fois** : si l'interface est ouverte deux fois, la seconde ne reçoit rien.
