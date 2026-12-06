# Référence

Les fichiers du vimu-sampler, ce qu'il reçoit de TouchDesigner, les messages acceptés par le panneau, ses sorties et le format des presets. Les messages sont listés en tête de `vimu_panel.js` et `vimu_panel3.js` : c'est le code qui fait foi.

## Fichiers

**[Télécharger vimu-sampler.zip](../../../telechargements/vimu-sampler.zip)** (les patchs, les panneaux, `vimu-voix.maxpat`, la pièce `defaut` et le LISEZMOI), ou chaque fichier dans le dossier [max/vimu-sampler](https://github.com/signature-composition-gestuelle/signature-composition-gestuelle.github.io/tree/main/max/vimu-sampler) du dépôt.

| Fichier | Rôle |
|---|---|
| [vimu-sampler-mono.maxpat](https://github.com/signature-composition-gestuelle/signature-composition-gestuelle.github.io/blob/main/max/vimu-sampler/vimu-sampler-mono.maxpat) | version mono : un son par main |
| [vimu-sampler-multi.maxpat](https://github.com/signature-composition-gestuelle/signature-composition-gestuelle.github.io/blob/main/max/vimu-sampler/vimu-sampler-multi.maxpat) | version grilles : un son fixe ou une grille de sons par main |
| [vimu_panel.js](https://github.com/signature-composition-gestuelle/signature-composition-gestuelle.github.io/blob/main/max/vimu-sampler/vimu_panel.js) | panneau de la version mono (`[v8ui]`) |
| [vimu_panel3.js](https://github.com/signature-composition-gestuelle/signature-composition-gestuelle.github.io/blob/main/max/vimu-sampler/vimu_panel3.js) | panneau de la version grilles (`[v8ui]`) |
| [vimu-voix.maxpat](https://github.com/signature-composition-gestuelle/signature-composition-gestuelle.github.io/blob/main/max/vimu-sampler/vimu-voix.maxpat) | audio d'une voix : `groove~ sons.1 1`, deux `line~` (vitesse, gain), panoramique à puissance constante ; argument = panoramique de 0 à 1 (le patch utilise 0.2 et 0.8) |
| `presets/vimu_presets_<pièce>.json` | une pièce : ses presets et sa banque de sons (créé et mis à jour par le panneau) |
| `vimu_panel_config.json` | propre à la machine, créé au premier lancement : dernier état, pièce, lieux de sons, thème (hors du dépôt) |

Tous les fichiers dans le même dossier. Chaque patch contient un sous-patch `[p readme]` : description et historique des modifications. Les deux versions partagent `vimu_panel_config.json` : ne pas les ouvrir en même temps.

## Le patch

```
 [r vimu_l_palm] [r vimu_l_index] [r vimu_r_palm] [r vimu_r_index]   [r vimu_body3d] (grilles)
 |               |                |               |                   |
 [prepend /vimu/l_palm] …                                             [prepend /body3d/feat]
 |
 [dropfile] → [prepend drop]     [key] → [prepend typed]
 |
 [v8ui vimu_panel.js]  (ou vimu_panel3.js)          [polybuffer~ sons] : rempli par le panneau
 | | |        | | |        |                   |
 0 1 2        3 4 5        6                   7
 voix gauche  voix droite  [s vimu_reglages]   [s vimu_events] ; [route dialog] → [opendialog fold] → [prepend /banque/choisi]
 |            |
 [vimu-voix 0.2]  [vimu-voix 0.8]  →  [live.gain~] (−12 dB au chargement)  →  [ezdac~]
```

On peut aussi envoyer directement `/vimu/l_palm <22 valeurs>` dans l'entrée du panneau (par exemple après un `[route /vimu/l_palm …]`).

## Ce qu'il reçoit de TouchDesigner

### /vimu/&lt;capteur&gt; (script 11_virtual_imu)

22 valeurs, toutes en float, pour chaque capteur : `l_palm`, `l_index`, `r_palm`, `r_index`. Chaque voix lit le capteur choisi par son réglage CAPTEUR (gauche = `l_…`, droite = `r_…`). Détail complet dans la [fiche du script](../../../scripts/11-virtual-imu/index.html).

| Indice | Valeur | Utilisée par le panneau |
|---|---|---|
| 0-2 | position | — |
| 3-5 | vitesse | — |
| 6-8 | accélération | — |
| 9-11 | gyroscope (rotation par axe) | mode 1 |
| 12 | speed | — |
| 13 | acc | — |
| 14 | rot : vitesse de rotation (°/s) | mode 1 |
| 15 | rot_env : enveloppe de rotation | modes 2 et 3 |
| 16 | rot_idx : indice rotation / translation | — |
| 17 | open : ouverture de la main | — |
| 18 | closed : main fermée | PORTE |
| 19-20 | hit, hit_vel | — (`/vimu/hit` n'est pas utilisé) |
| 21 | valid | 0 = main perdue : la voix s'efface (gain à 0 en 300 ms) |

Le mode 1 lit la rotation brute : côté TouchDesigner, Lissage du gyroscope et Rotation gardée en geste rapide la modifient. Les modes 2 et 3 lisent l'enveloppe : côté TouchDesigner, Bruit de rotation au repos, Rotation pour enveloppe = 1, montée et descente (voir la [référence de vimu](../../../interface/reference/vimu/index.html)).

### /body3d/feat (script 03_body3d_feat, version grilles)

25 valeurs, par `[r vimu_body3d]`. Le panneau lit le poignet gauche (12-14) et le poignet droit (15-17), par rapport au milieu des épaules, dans le repère du tronc (X vers la gauche de la personne, Y vers le haut, Z vers l'avant), et `valid` (24). Détail dans la [fiche du script](../../../scripts/03-body3d-feat/index.html).

- La grille est vue comme la personne la voit : u = −X (colonne 1 à sa gauche), y vers le haut (ligne 1 en haut). La zone est donnée dans cette unité : gauche, droite, bas, haut (défaut −1,8 / +1,8 / −1,8 / +1,2, à calibrer).
- Position plus vieille que 400 ms, ou `valid` = 0 : position inconnue.
- Marge de 12 % d'une case aux frontières : près d'une frontière, la main reste dans la case précédente.
- La case est lue au début du geste (prise en mode 1, début du geste en mode 2, déclenchement en mode 3) et garde son son jusqu'à la fin. Case vide, main hors grille, position inconnue ou son absent : la voix se tait pour ce geste.
- La profondeur (Z) n'est pas utilisée.

## Messages acceptés par le panneau

Dans l'unique entrée du `[v8ui]`.

### Données

| Message | Effet |
|---|---|
| `/vimu/l_palm <22 valeurs>` (ou `l_index`, `r_palm`, `r_index`) | données de virtual_imu |
| `gauche <22 valeurs>` · `droite <22 valeurs>` | données directes d'une voix, quel que soit le capteur choisi |
| `/body3d/feat <25 valeurs>` | position des poignets (grilles) |
| `drop <chemin>` | dossier ou fichier glissé (`[dropfile]` → `[prepend drop]`) : ajouté à la banque, ou la remplace, ou nouveau chemin d'un dossier à relocaliser |
| `buf <nom>` | nom du `polybuffer~` (défaut `sons`) |
| `sons clear` · `sons append <nom>` · `count <n>` | ancienne liste de sons (secours) |

### Réglages (à la spat5)

| Message | Effet |
|---|---|
| `/gauche/<param> <valeur>` · `/droite/<param> <valeur>` | règle une voix |
| `/deux/<param> <valeur>` | les deux voix |
| `<param> <valeur>` | sans voix : les deux voix (comme les messages de la version précédente) |
| `/<voix>/<param> get` | valeur par la sortie 6 |
| `/<voix>/<param> default` | valeur d'origine |
| `/<voix>/<param> lock` · `unlock` | verrou : ni les messages ni les presets ne changent le réglage |
| `/<voix>/<param> ramp <cible> <ms>` · `stop` | rampe, arrêt de la rampe |
| `/copy gauche droite` · `/copy droite gauche` | copie les réglages sauf actif, capteur et son |

Les réglages d'une voix :

| Nom | Valeurs (défaut) | Sens |
|---|---|---|
| `mode` | 1, 2, 3 (1) | 1 bouton, 2 archet, 3 déclenchement |
| `actif` | 0, 1 (1) | voix active |
| `capteur` | palm, index (palm) | capteur lu |
| `grille` | fixe, a, b (fixe) | grilles : SOURCE du son |
| `sample` | numéro ou nom (0) | son de la voix |
| `porte` | 0, 1, 2 (0) | aucune, main fermée, main ouverte ; mode 1 : main qui joue (0 = fermée) ; modes 2 et 3 : main qui autorise |
| `dead` | 0 à 150 °/s (25) | rotation ignorée au repos |
| `relance` | 0, 1 (1) | modes 1 et 2 : repartir du début à chaque prise ou nouveau geste |
| `random` | 0, 1 (0) | modes 2 et 3 : son au hasard à chaque nouveau geste |
| `courbe` | oct, lin (oct) | mode 1 : oct = de dead à dead + rotmax, vitesse de vmin à vmax régulièrement en hauteur (vmin > 0, sinon linéaire depuis 0) ; lin = rotation ÷ ref, bornée par vmin et vmax |
| `vmin` | 0 à 2 (0) | mode 1 : vitesse min quand la main tourne |
| `vmax` | 0,05 à 4 (2) | mode 1 : vitesse max (2 = une octave au-dessus) |
| `rotmax` | 10 à 1080 °/s (360) | mode 1, oct : rotation au-delà de dead qui donne vmax |
| `ref` | 10 à 1080 °/s (180) | mode 1, lin : rotation qui donne la vitesse 1 |
| `inertie` | 0 à 2000 ms (0) | mode 1 : lissage de la vitesse, en hauteur |
| `hyst` | 0 à 1 (0,7) | mode 1 : démarre au-dessus de dead, s'arrête sous dead × hyst |
| `arret` | vitesse, volume (vitesse) | mode 1 : arrêt en ralentissant, ou par le volume sans transposition |
| `fixe` | 0, 1 (0) | mode 1 : toujours lire en avant |
| `lacher` | 0 à 3000 ms (1500) | mode 1 : ralentissement quand la main s'ouvre |
| `onset` | 0 à 1 (0,05) | mode 2 : enveloppe qui marque un nouveau geste |
| `seuil` | 0 à 1 (0,3) | mode 3 : enveloppe qui déclenche |

### Presets

| Message | Effet |
|---|---|
| `/preset/save <nom> [gauche·droite·deux]` | enregistre (portée au choix) |
| `/preset/recall <nom ou numéro>` | rappelle |
| `/preset/next` · `/preset/prev` | suivant, précédent (par numéros) |
| `/preset/undo` | annule le dernier rappel |
| `/preset/number <nom> <numéro>` | donne un numéro (une décimale) ; `none` le retire |
| `/preset/rename <ancien> <nouveau>` · `/preset/delete <nom>` | renomme, supprime |
| `/preset/list` | liste par la sortie 7 |
| `/preset/file <nom>` | change de pièce (`presets/vimu_presets_<nom>.json`, créé s'il n'existe pas) |

Les messages ne sont jamais bloqués par la sécurité « réglages non sauvés » (elle ne vaut que pour la souris).

### Banque de sons et lieux de sons

| Message | Effet |
|---|---|
| `/banque/charger` | charge la banque dans `polybuffer~ sons` |
| `/banque/ajouter <chemin>` · `/banque/remplacer <chemin>` | ajoute un dossier ou un fichier, ou remplace la banque |
| `/banque/retirer <n ou nom>` | retire une source |
| `/banque/relocaliser <n> <chemin>` | nouveau chemin d'une source |
| `/banque/glisser ajouter` · `remplacer` | effet d'un glisser |
| `/banque/sousdossiers 0` · `1` | avec ou sans les sous-dossiers |
| `/banque/liste` | état de la banque par la sortie 7 |
| `/banque/choisi <chemin>` | réponse de `[opendialog fold]` |
| `/lieux/ajouter <chemin>` · `/lieux/retirer <n>` · `/lieux/liste` | lieux de sons de la machine |

### Grilles (version grilles)

| Message | Effet |
|---|---|
| `/grille/a/colonnes <1-6>` · `/grille/a/lignes <1-6>` · `/grille/a/taille <c> <l>` | taille de la grille A (`b` pour B) |
| `/grille/a/zone <gauche> <droite> <bas> <haut>` | zone, dans le repère décrit plus haut |
| `/grille/a/case <col> <ligne> <son>` | son d'une case : numéro, nom, ou `aucun` |
| `/grille/a/vider` · `/grille/a/calibrer` · `/grille/a/copier b` | vider, calibrer (3 s), copier vers l'autre grille |
| `/gauche/grille fixe` · `a` · `b` | source du son d'une voix |
| `/page jeu` · `/page grilles` | page affichée |

### Divers

| Message | Effet |
|---|---|
| `/dump` | tous les réglages |
| `version` | numéro de version (aussi en bas à droite du panneau) |
| `theme ambre` · `vert` · `cyan` · `brightness <0.2-1>` · `glow <0-7>` | affichage |
| `typed <code>` | clavier (`[key]` → `[prepend typed]`) : saisie des valeurs et des noms, recherche dans un menu ouvert |

## Sorties

| Sortie | Contenu |
|---|---|
| 0, 1, 2 | voix gauche : `vitesse <v> <ms>` → `[line~]` → vitesse de `groove~` ; `gain <g> <ms>` → `[line~]` ; messages pour `groove~` (position, `set`, `loop`) |
| 3, 4, 5 | voix droite, idem |
| 6 | chaque changement de réglage : `/<voix>/<param> <valeur>` (et réponses à `get`) → `[s vimu_reglages]` |
| 7 | événements : `<voix> saisi`, `lache`, `geste`, `declenche <gain>`, `main perdue`, `son_introuvable <nom>`, `son_non_charge <nom>`, `case`, `muet`, `preset`, `banque <état> <sons> <introuvables>`, `dialog`, `info` / `error <texte>` → `[s vimu_events]` |

## Format des presets

Un fichier par pièce, `presets/vimu_presets_<pièce>.json`, écrit aussitôt à chaque SAUVER et à chaque changement de la banque :

```
{
 "presets": {
  "readme": {
   "num": 1,
   "saved": "2026-12-04T15:30",
   "gauche": { "mode": 1, "porte": 2, "dead": 25, "vmax": 2, "lacher": 10, …, "son": { "src": "d1", "rel": "…", "name": "…", "dur": 1234, "path": "…" } },
   "droite": { "mode": 1, "porte": 2, "dead": 25, "vmax": 1, "lacher": 20, … },
   "grilles": { "a": { "cols": 3, "rows": 3, "zone": [-1.8, 1.8, -1.8, 1.2], "cells": { "0,0": { … } } }, "b": { … } }
  }
 },
 "banque": { "sources": [ { "id": "d1", "name": "…", "path": "/Users/…/sons", "parent": "…", "kind": "dir" } ], "sub": 1 }
}
```

- `num` : numéro facultatif ; `gauche` et `droite` selon la portée ; `grilles` seulement pour la version grilles (un preset réenregistré depuis la version mono perd ses grilles).
- Le son d'une voix (et d'une case) est gardé par son **identité** : source de la banque (`src`), chemin dans le dossier (`rel`), nom, durée, chemin complet. Un son qu'on ne retrouve pas rend la voix muette ; jamais un autre son à sa place.
- `banque.sources` : dossiers (`dir`) et fichiers (`file`) glissés, avec leur chemin complet ; `sub` : sous-dossiers compris.
- `vimu_panel_config.json` (machine, hors du dépôt) : dernier état (réglages des deux voix, grilles, page, preset en cours), pièce, lieux de sons, thème. Écrit 1,5 s après chaque changement.

## Chargement des sons

- Le panneau remplit lui-même `polybuffer~ sons` (objet JS `PolyBuffer`, `append(chemin complet)`, 5 à 14 ms par son), seulement sur demande (CHARGER ou `/banque/charger`), jamais pendant le jeu. Ne pas glisser de sons directement dans le `polybuffer~`.
- `PolyBuffer.dump()` ne donne que le nom du fichier (Max 9.2) : le panneau garde lui-même les chemins chargés (Dict `vimu_panel_sons`, qui survit au rechargement du script tant que Max est ouvert).
- Un dossier introuvable est cherché par son nom dans chaque lieu de sons, puis à côté du patch, puis (fichier seul) dans les chemins de recherche de Max.
- Plusieurs dossiers glissés ensemble, ou pendant un chargement, rejoignent une file d'attente.
