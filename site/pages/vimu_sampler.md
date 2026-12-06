# vimu-sampler

Jouer des sons avec la rotation des mains. Chaque main fait tourner, défiler ou déclencher un son, d'après la rotation mesurée par les [capteurs virtuels](../../interface/vimu/index.html) de TouchDesigner. Tout se règle dans un seul panneau : les deux mains côte à côte, un moniteur qui montre ce que fait chaque main, les presets et la banque de sons.

## Deux versions

| Version | Patch | Pour quoi |
|---|---|---|
| **mono** | `vimu-sampler-mono.maxpat` | un son par main |
| **grilles** | `vimu-sampler-multi.maxpat` | pour chaque main, un son fixe, ou une **grille de sons** placée devant soi : la case où commence le geste choisit le son |

Les deux se jouent de la même façon ; la version grilles ajoute la page GRILLES. **Ne pas ouvrir les deux en même temps** : elles partagent le même fichier de réglages de la machine.

## Ce qu'il faut

- Max 9, et le vimu-sampler : **[télécharger vimu-sampler.zip](../../telechargements/vimu-sampler.zip)**, puis le décompresser où l'on veut. Garder ensemble tous les fichiers du dossier : les deux patchs, leurs panneaux (`vimu_panel.js` pour mono, `vimu_panel3.js` pour grilles), `vimu-voix.maxpat` et le dossier `presets/`.
- Dans TouchDesigner, le script [Capteurs virtuels](../../scripts/11-virtual-imu/index.html) qui envoie `/vimu/l_palm`, `/vimu/r_palm`… Pour les grilles, en plus, le [Repère du tronc 3D](../../scripts/03-body3d-feat/index.html) (`/body3d/feat`).
- Dans Max, le patch de réception OSC qui fait suivre ces messages sur `[s vimu_l_palm]`, `[s vimu_r_palm]` (et `vimu_l_index`, `vimu_r_index`), et pour les grilles `/body3d/feat` sur `[s vimu_body3d]`.
- Des sons : un ou plusieurs dossiers.

## Démarrer

1. Ouvrir le patch depuis le dossier décompressé : `vimu-sampler-mono.maxpat` ou `vimu-sampler-multi.maxpat`.
2. **Glisser un dossier de sons** sur le cadre, à gauche du panneau. Il entre dans la banque de la pièce et se charge.
3. Pour chaque main, choisir le **mode** (les gros boutons en tête de colonne : BOUTON, ARCHET, DÉCLENCH.) et le **SON**.
4. Jouer, régler, puis **SAUVER** un preset.
5. Aux ouvertures suivantes : le panneau retrouve les derniers réglages. Cliquer sur **CHARGER** (il clignote) pour charger les sons : rien ne se charge tout seul, pour ne jamais interrompre le jeu.

## Les trois modes

| Mode | Ce que fait la main |
|---|---|
| **1 · BOUTON** | La main **tient** le son : tant qu'elle est fermée (ou ouverte, selon PORTE), la rotation fait défiler le son, d'autant plus vite qu'elle tourne vite, dans un sens ou dans l'autre. Quand la main s'ouvre, le son ralentit et s'arrête. |
| **2 · ARCHET** | Le son tourne en boucle ; son **volume suit la rotation**, comme un archet : on tourne, il sonne ; on s'arrête, il se tait. |
| **3 · DÉCLENCH.** | Un **geste franc** de rotation lance le son en entier, une fois. |

Le moniteur, sous les réglages, montre pour chaque main la rotation, l'enveloppe, la vitesse de lecture, le son joué et le dernier événement ; à droite, la courbe vitesse / rotation du mode 1, ou les 5 dernières secondes de l'enveloppe en modes 2 et 3.

## Les réglages importants

Les réglages qui ne servent pas dans le mode choisi sont **grisés** ; ils restent réglables. Comme dans l'[interface des scripts](../../interface/index.html) : glisser sur la barre (Maj = fin), Alt-clic = valeur d'origine, double-clic = taper une valeur, cadenas = protéger. G → D et D → G copient les réglages d'une main à l'autre (sauf actif, capteur et son).

### Son et geste (tous les modes)

| Réglage | Ce qu'il change |
|---|---|
| CAPTEUR | la **paume** ou le **bout de l'index** |
| SOURCE (grilles) | **SON FIXE**, ou le son de la case de la **GRILLE A** ou **B** |
| SON | le son de la main |
| PORTE | quelle main joue : **FERMÉE** ou **OUVERTE** (AUCUNE : en mode 1, comme fermée) |
| DEAD °/S | la rotation en dessous de laquelle rien ne se passe (le tremblement au repos). Monter si le son part tout seul |
| RELANCE | repartir du début du son à chaque nouvelle prise ou nouveau geste |
| RANDOM | modes 2 et 3 : un son au hasard à chaque nouveau geste |

### Mode 1 · BOUTON

| Réglage | Ce qu'il change |
|---|---|
| VMIN, VMAX | vitesse de lecture la plus lente et la plus rapide (1 = vitesse normale, 2 = une octave au-dessus ; les demi-tons sont affichés) |
| COURBE | **OCTAVES** : la hauteur monte régulièrement de VMIN à VMAX quand la rotation va de DEAD à DEAD + ROTMAX. **LINÉAIRE** : vitesse = rotation ÷ REF |
| ROTMAX °/S | (octaves) la rotation, au-delà de DEAD, qui donne VMAX |
| REF °/S | (linéaire) la rotation qui donne la vitesse normale |
| INERTIE MS | la vitesse rejoint celle du geste en à peu près ce temps : la hauteur glisse au lieu de sauter |
| HYST | le son démarre au-dessus de DEAD et s'arrête sous DEAD × HYST : évite qu'il hésite au seuil |
| ARRÊT | le son s'arrête en **ralentissant** (VITESSE) ou en **baissant le volume** sans changer de hauteur (VOLUME) |
| FIXE | toujours lire en avant (sinon le sens suit le sens de rotation) |
| LÂCHER MS | combien de temps le son met à ralentir quand la main s'ouvre |

### Mode 2 · ARCHET et mode 3 · DÉCLENCH.

| Réglage | Ce qu'il change |
|---|---|
| ONSET (mode 2) | l'enveloppe qui marque un **nouveau geste** (pour RELANCE et RANDOM). Monter si un geste continu est coupé en plusieurs |
| SEUIL (mode 3) | l'enveloppe qu'il faut dépasser pour **déclencher**. Monter si le son part trop facilement ; baisser si un geste franc ne déclenche pas |

La sensibilité de l'enveloppe elle-même se règle dans TouchDesigner, page Rotation des [capteurs virtuels](../../interface/vimu/index.html) (Rotation pour enveloppe = 1, montée, descente, bruit au repos).

Réglages notés au jeu (mode 1, main ouverte qui joue, FIXE, INERTIE 200 ms, OCTAVES, ROTMAX 360) : main droite VMAX 1, LÂCHER 20 ms ; main gauche VMAX 2, LÂCHER 10 ms, « bien pour la manipulation du son ». C'est le preset « readme » (n° 1) de la pièce `defaut`.

## La banque de sons et CHARGER

- **La banque** appartient à la pièce : ce sont les dossiers (et fichiers) qu'on y a glissés. Glisser un dossier sur le cadre l'**ajoute** à la banque (ou la **remplace**, au choix dans la fenêtre BANQUE), avec ou sans ses sous-dossiers.
- **CHARGER** charge les sons de la banque. Il clignote tant que les sons ne sont pas chargés. On ne charge jamais pendant le jeu.
- **La fenêtre BANQUE** (clic sur la case BANQUE, en haut) : les dossiers de la pièce, leur état, AJOUTER, RETIRER, RELOCALISER.
- **Un son absent** (pas encore chargé, ou introuvable) rend la voix **muette**, signalée en rouge : jamais un autre son à sa place.
- **Un dossier a bougé** (autre machine, disque renommé) : fenêtre BANQUE › RELOCALISER, puis désigner le dossier. Le nouvel endroit est retenu comme **lieu de sons** de cette machine : les autres dossiers y sont cherchés aussi.

## Les presets et la pièce

- **La pièce** est un fichier (case FICHIER, en bas à droite) : il garde ses presets et sa banque de sons. Une pièce par œuvre ; changer de pièce change de presets et de banque.
- **SAUVER** enregistre un preset, pour la main gauche, la droite ou les deux. C'est écrit aussitôt dans le fichier de la pièce.
- Les presets se rappellent par le menu, se numérotent (une décimale : `2.5` entre 2 et 3), se parcourent avec ◂ ▸, se renomment, se suppriment (deux clics) ; ANNULER revient en arrière.
- **Sécurité** : rappeler un preset ou changer de pièce **à la souris** alors que les réglages n'ont pas été sauvés ouvre une question : SAUVER ET CONTINUER · CONTINUER SANS SAUVER · ANNULER.
- Les réglages en cours sont gardés tout seuls : à la prochaine ouverture, le panneau les retrouve.

## Les grilles et CALIBRER {#grilles}

Version grilles seulement. Une grille de 1 à 6 colonnes et de 1 à 6 lignes est posée devant soi, à hauteur du buste. Chaque case peut recevoir un son. Quand une main commence un geste (la prise en mode 1, le début du geste en mode 2, le déclenchement en mode 3), **la case où elle se trouve choisit le son**, qui reste jusqu'à la fin du geste. Deux grilles, A et B, se préparent à l'avance ; chaque main choisit la sienne avec SOURCE.

- Page **GRILLES** (bouton en haut) : A ou B, nombre de colonnes et de lignes, la zone, le son de chaque case (ou case muette), et les deux mains en direct avec la case visée.
- La grille est vue **comme la personne la voit** : colonne 1 à sa gauche, ligne 1 en haut.
- **CALIBRER** : on a 3 secondes pour placer une main à un coin de la zone voulue et l'autre au coin opposé ; la zone se règle d'après les deux mains.
- Copier vers l'autre grille, ou vider la grille (deux clics).
- Main hors de la grille, case vide, position inconnue ou son absent : la main se tait pour ce geste (signalé en rouge).

## Si ça ne réagit pas comme prévu

| Ce qu'on observe | Quoi faire |
|---|---|
| Aucun son, la colonne est rouge « NON CHARGÉ » | Cliquer sur CHARGER. |
| « INTROUVABLE » en rouge | Le dossier a bougé : fenêtre BANQUE › RELOCALISER. |
| Rien ne bouge dans le moniteur | Les données des capteurs n'arrivent pas : vérifier que TouchDesigner envoie et que le patch de réception fait suivre sur `vimu_l_palm`, `vimu_r_palm`. Le voyant « valide » de la main doit être allumé. |
| Le son part tout seul, main immobile | Monter DEAD. |
| En mode 1, le son hésite au démarrage | Baisser HYST, ou monter DEAD. |
| En mode 1, la hauteur saute | Monter INERTIE. |
| En mode 1, le son monte trop haut (ou pas assez) | Baisser (ou monter) VMAX ; en OCTAVES, ajuster ROTMAX. |
| Le son ne s'arrête pas assez vite quand la main s'ouvre | Baisser LÂCHER. |
| La main qui joue est la mauvaise (ouverte au lieu de fermée) | Régler PORTE. |
| En mode 3, le son part trop souvent | Monter SEUIL. |
| En mode 2, un geste est coupé en plusieurs | Monter ONSET. |
| Grilles : la main se tait, « POSITION INCONNUE » | `/body3d/feat` n'arrive pas sur `vimu_body3d`, ou le script 03 ne calcule plus (lui ajouter un CHOP Execute). |
| Grilles : la case visée n'est pas la bonne | Refaire CALIBRER, ou régler la zone à la main. |
| Un preset rappelé n'a pas le bon son | Le son est rangé par son dossier et son nom : vérifier que la bonne pièce (FICHIER) et la bonne banque sont chargées. |

## Depuis Max

Un message dans l'entrée du panneau change un réglage comme à la souris :

```
[/gauche/vmax 1(            main gauche : vitesse max 1
[/deux/dead 25(             les deux mains
[/droite/inertie ramp 400 2000(   y va en 2 secondes
[/preset/recall 1(          rappelle le preset numéro 1
[/banque/charger(           charge les sons
```

La liste complète est dans la [référence](reference/index.html).
