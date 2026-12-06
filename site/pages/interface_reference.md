# Référence

Comment l'interface Max et le pont TouchDesigner fonctionnent, s'installent et se parlent, puis, script par script, chaque paramètre en détail.

## Principe

Deux pièces travaillent ensemble : le **pont** `touchdesigner/00_bridge.py`, un Script CHOP dans TouchDesigner, et l'**interface** `max/td-params/sig_tdparams.js`, un objet `[v8ui]` dans le patch Max `sig_tdparams.maxpat`.

<svg class="chain" viewBox="0 0 760 200" role="img" aria-label="Aller-retour : les scripts TouchDesigner, le pont, l'interface Max ; schéma et valeurs vers Max sur le port 10306, réglages vers TouchDesigner sur le port 10305">
<rect class="bx" x="1" y="50" width="198" height="64"/><text x="14" y="78">Scripts TD</text><text class="s" x="14" y="98">panneaux</text>
<rect class="bx" x="281" y="50" width="198" height="64"/><text x="294" y="78">Pont</text><text class="s" x="294" y="98">00_bridge.py</text>
<rect class="bx" x="561" y="50" width="198" height="64"/><text x="574" y="78">Interface Max</text><text class="s" x="574" y="98">[v8ui]</text>
<path class="ln" d="M199 70H275"/><path class="hd" d="M281 70l-8 -4v8z"/><text class="s" x="204" y="40">lit</text>
<path class="ln back" d="M281 94H205"/><path class="hd" d="M199 94l8 -4v8z"/><text class="s" x="204" y="136">applique</text>
<path class="ln" d="M479 70H555"/><path class="hd" d="M561 70l-8 -4v8z"/><text class="s" x="484" y="40">10306</text>
<path class="ln back" d="M561 94H485"/><path class="hd" d="M479 94l8 -4v8z"/><text class="s" x="484" y="136">10305</text>
<text class="s" x="561" y="170">souris, clavier, presets,</text><text class="s" x="561" y="188">[s to_sig_interface]</text>
</svg>

- **Découverte automatique.** Le pont cherche les Script CHOP et DAT de `/project1` et expose ceux qui ont un *alias* (table `bridge_alias`). Il lit leurs paramètres personnalisés (ceux du panneau de paramètres, après Setup Parameters) et quelques paramètres natifs choisis (table `bridge_extra` : par défaut les seuils de confiance de MediaPipe).
- **Le schéma.** Le pont envoie à Max la liste des scripts et, pour chaque paramètre, son nom, sa page, son libellé, son type, sa plage, sa valeur par défaut et sa valeur actuelle. L'interface construit ses pages à partir de là : rien n'est écrit en dur dans Max.
- **Dans les deux sens, sans écho.** Un réglage fait dans Max est appliqué dans TouchDesigner ; un réglage fait dans TouchDesigner (à la souris dans le panneau, par la calibration d'un script…) revient dans Max. Ce qu'on vient de régler ne revient pas en boucle.
- **Ce qui est automatique.** Un nouveau script avec un alias, un nouveau paramètre dans un script : le pont change d'empreinte, l'interface le voit au ping suivant (toutes les 2 s) et redemande le schéma. Il suffit de faire Setup Parameters dans le script.
- **Ce qui ne passe pas.** Les choix d'opérateurs (DAT source, OSC Out DAT) restent dans le panneau de TouchDesigner : ils ne sont pas dans l'interface.

## Installation

### Dans TouchDesigner

1. Créer un **Script CHOP** dans `/project1` (par exemple `script_bridge`), coller `00_bridge.py` dans son DAT de callbacks, puis **Setup Parameters**.
2. Le pont crée tout seul, à côté de lui, les tables `bridge_alias` et `bridge_extra`, l'OSC In DAT `bridge_oscin` (port 10305) et l'OSC Out DAT `bridge_oscout` (port 10306). Le bouton « Créer / compléter tables et OSC DAT » fait la même chose à la demande.
3. Le surveiller avec un **CHOP Execute** vide (Value Change activé), comme les autres scripts : sinon un CHOP sans viewer ne cuit plus.
4. Dans **`bridge_alias`** (colonnes `operateur | alias | statut`), donner un alias aux scripts à exposer. Les scripts connus reçoivent leur alias d'office (`head_ypr`, `vimu`…) ; un nouveau script apparaît « à décider » tant qu'on ne lui a pas donné d'alias. Un alias est un nom court, en minuscules : c'est lui qu'on écrit dans les messages Max.
5. Dans **`bridge_extra`** (colonnes `operateur | parametres | alias`), les paramètres natifs à exposer, noms séparés par des espaces, motifs acceptés (`H*conf`). Pour trouver les noms : écrire l'opérateur dans « Opérateur à inspecter », puis « Lister les paramètres de cet opérateur ».
6. Passer le **Mode** du pont sur **Perform**. Il démarre en Simulation : tout s'imprime dans le Textport et rien n'est appliqué aux scripts, pour vérifier sans risque.

Les modes du pont :

| Mode | Ce qui se passe |
|---|---|
| Perform | silencieux ; chaque erreur ne s'imprime qu'une fois |
| Journal | tout ce qui passe s'imprime dans le Textport |
| Simulation | tout s'imprime, rien n'est appliqué aux scripts (avec « En simulation, envoyer quand même vers Max », l'interface se remplit quand même) |

Les boutons du panneau : **Publier le schéma vers Max** (comme RELIRE dans l'interface), **Afficher l'état** (ports, connexion avec Max, messages reçus et envoyés, erreurs, scripts exposés, « à décider », introuvables), **Écrire le schéma JSON** (fichier `bridge_schema.json` dans le dossier du projet), **Lister les paramètres de cet opérateur**. Tous les réglages du pont sont expliqués dans [Le pont](pont/index.html).

### Dans Max

1. Installer le package **spat5** (objets `spat5.osc.udpreceive`, `spat5.osc.udpsend`, `spat5.osc.iter`).
2. [Télécharger td-params.zip](../../telechargements/td-params.zip) (ou le dossier `max/td-params` du dépôt), le décompresser, puis ouvrir `sig_tdparams.maxpat` **depuis son dossier** : il trouve `sig_tdparams.js` à côté de lui, et range les presets dans `presets/`.
3. **Un seul patch à la fois** : le port 10306 ne peut être écouté que par un seul objet. Un second patch ouvert ne reçoit rien.

La chaîne dans le patch :

```
 [spat5.osc.udpreceive @port 10306]
 |
 [routepass FullPacket]      (les bundles OSC arrivent en « FullPacket <taille> <adresse> »)
 |                 |
 |            [spat5.osc.iter]   (les dégroupe en messages)
 |                 |
 [v8ui sig_tdparams.js]  <-  [r to_sig_interface]  <-  vos messages
 |          |          |       <-  [key] -> [prepend typed]   (clavier)
 sortie 0   sortie 1   sortie 2
 |          |          infos et erreurs
 |          chaque changement : /<alias>/<param> <valeur>
 [spat5.osc.udpsend 127.0.0.1 @port 10305]
```

Les messages se donnent à l'interface par **`[s to_sig_interface]`** depuis n'importe quel endroit du patch (ou d'un autre patch ouvert), sans câble.

## Lire l'écran

![La page Seuils du script head_ypr](../../images/interface/page-parametres.png){.shot}

La page Seuils du script `head_ypr`, en thème ambre.
{.cap}

### En-tête

- À gauche, le titre ; en mode concert, le numéro et le nom du preset courant, et le suivant.
- À droite : version du pont (`TD` suivi de son numéro), nombre de scripts et de paramètres reçus, puis **OK** (schéma complet), **RÉCEPTION…** (en cours) ou **INCOMPLET** en rouge (des messages UDP se sont perdus : l'interface garde l'ancien schéma et redemande, cinq fois au plus). **TD ABSENT** en rouge : aucun ping depuis 5 s.
- **RELIRE** : redemande tout le schéma à TouchDesigner.
- Le **voyant** : vert = TouchDesigner répond, rouge = absent.

### Liste des scripts

Un script par ligne, sous son alias. Le petit **voyant carré** à gauche :

| Voyant | Sens |
|---|---|
| allumé | le script envoie son OSC |
| éteint, nom suivi de MUET | tous ses interrupteurs d'envoi sont coupés |
| rouge, nom suivi de BYP | l'opérateur est en bypass dans TouchDesigner |
| nom grisé | le script n'a aucun paramètre exposé (`pose_img`, `hands_status`, frappes v1 pour l'instant) |

Cliquer sur le voyant coupe ou rétablit l'envoi du script (voir [souris et clavier](#souris-et-clavier)). Un **trait bleu** au bord droit d'une ligne : une valeur du script diffère du preset courant.

### Pages et lignes de paramètres

Les **onglets** reprennent les pages du panneau de paramètres du script (Head, Seuils, OSC…). Un trait bleu sous un onglet : une valeur de cette page diffère du preset courant.

Une ligne par paramètre :

- **le libellé**, celui du panneau de TouchDesigner ;
- pour un nombre, une **barre de LED** (plage du panneau, de gauche à droite), avec deux petits points au-dessus et au-dessous qui marquent la **valeur par défaut** du code ;
- la **valeur en 7 segments**, alignée sur la virgule : les chiffres éteints dessinent la place des chiffres possibles ;
- pour une case : un rond allumé et ON / OFF ; pour un menu : le choix entre ◂ ▸ ; pour un texte : un cadre ; pour un bouton : APPUYER, qui s'allume un instant quand on appuie ;
- à droite, le **cadenas** (plein = verrouillé) ;
- à gauche, un **trait bleu** quand la valeur diffère du preset courant.

### Barre des presets et barre du bas

PRESET, le **numéro** du preset courant (double-clic pour le changer), son **nom** (clic = menu de tous les presets), SAUVER et la portée PAGE / SCRIPT / TOUT, ANNULER, RENOMMER, SUPPR., VÉRIF., et à droite CONCERT. Tout est expliqué dans [Presets](#presets).

En bas : les messages de l'interface (réglage envoyé, preset rappelé, erreurs en rouge, effacés après 6 s), le **fichier de presets** courant (clic = changer de fichier ou en créer un) et la version de l'interface (`UI` suivi de son numéro).

## Souris et clavier {#souris-et-clavier}

| Geste | Effet |
|---|---|
| clic ou glisser sur une barre | règle la valeur à l'endroit du pointeur |
| Maj + glisser | réglage fin (dix fois plus lent), à partir de la valeur actuelle |
| Alt-clic sur une ligne | revient à la valeur par défaut du code |
| double-clic sur la valeur ou un texte | la taper au clavier ; Entrée valide, Échap annule |
| clic sur une case | ON / OFF |
| clic sur un menu | liste des choix |
| clic sur APPUYER | appuie sur le bouton du script (Calibrer…) |
| clic sur le cadenas | verrouille / déverrouille |
| clic sur le voyant d'un script | coupe / rétablit tout son envoi OSC |
| clic sur un nom de script, sur un onglet | change de script, de page |

**Verrous.** Un paramètre verrouillé ne se règle plus depuis Max : ni à la souris, ni par les messages, ni par les presets (le rappel le saute et le compte dans son message). Il reste réglable dans TouchDesigner, et sa valeur continue de s'afficher. Sont verrouillés d'office : les textes de la page OSC (adresses, préfixes, ID R-IoT), et `Mirrorx`, `Swapsides`, `Byside`, qui inversent les gestes s'ils changent en cours de pièce. Les verrous sont gardés dans `sig_tdparams_config.json`.

**Couper un script.** Le voyant coupe tous les interrupteurs de la page OSC dont le nom contient « send » (`oscsend`, `featsend`, `motionsend`, `sendriot`…). Le rétablissement remet chacun dans l'état d'avant la coupure. Le calcul continue dans TouchDesigner ; seul l'envoi s'arrête.

**Pendant un geste.** Pendant qu'on glisse sur une barre, et 300 ms après, les retours de TouchDesigner pour ce paramètre sont ignorés : la barre ne saute pas. L'interface envoie au plus 16 messages tous les 33 ms ; une rampe ou un glissement rapide n'envoie que la dernière valeur.

## Presets {#presets}

![Le menu des presets](../../images/interface/menu-presets.png){.shot}

Le menu des presets ouvert : tous les presets du fichier, en colonnes alignées (numéro, nom, script, page). Ceux qui ne concernent pas la page affichée sont plus sombres.
{.cap}

### Sauver

SAUVER demande un nom (Entrée valide). La **portée** choisie à côté décide de ce qui est gardé :

| Portée | Ce qui est gardé |
|---|---|
| PAGE | les paramètres de la page affichée du script affiché |
| SCRIPT | tous les paramètres du script affiché |
| TOUT | tous les paramètres de tous les scripts |

Le preset est **enregistré aussitôt** dans le fichier `presets/sig_presets_<pièce>.json`. Un fichier par pièce : `defaut` au départ, d'autres se créent depuis la barre du bas (+ NOUVEAU FICHIER…) ou par `/preset/file sine`. Ne vont pas dans les presets : les boutons, et les textes de la page OSC.

Sauver sous un nom qui existe remplace le preset et garde son numéro. Un nom ne peut pas être seulement un nombre (les nombres sont des numéros).

### Numéros

Les numéros sont **facultatifs** : un preset n'en a pas à la sauvegarde. Double-cliquer sur la case du numéro, taper le numéro, Entrée (vide = retirer le numéro). Il est enregistré aussitôt.

- une seule décimale : `21.5` se place entre 21 et 22, pour insérer un preset sans renuméroter ;
- les numéros sont **uniques** : un numéro déjà pris est refusé ;
- **suivant / précédent** suivent les numéros croissants ; ils ne font rien si le preset courant n'a pas de numéro, et s'arrêtent en fin de liste ;
- un preset se rappelle par son nom ou par son numéro (`/preset/recall 21.5`).

### Rappeler, annuler, vérifier

Rappeler un preset n'envoie que les valeurs qui **changent** (un rappel peut toucher des dizaines de paramètres : tout envoyer d'un coup saturait l'UDP). Le message en bas dit combien de valeurs ont changé, combien de valeurs verrouillées ont été sautées, quels paramètres du preset n'existent plus, quels scripts ont été coupés ou rétablis, et si les scripts ont changé depuis l'enregistrement du preset.

- **ANNULER** remet les valeurs d'avant le dernier rappel.
- **VÉRIF.** (actif par défaut) : contrôle après rappel. Quand tout est parti, l'interface envoie à TouchDesigner les valeurs attendues ; TouchDesigner applique celles qui ne sont pas arrivées (un message UDP perdu) et répond combien il en a rattrapé. Sans réponse en 2 s, le message le signale.
- **RENOMMER**, **SUPPR.** (cliquer deux fois en 3 s pour effacer) agissent sur le preset courant.

## Mode concert

![Le mode concert](../../images/interface/mode-concert.png){.shot}

Le mode concert : le preset courant en grand dans l'en-tête, les boutons d'édition éteints.
{.cap}

Le bouton CONCERT (ou `/concert 1`) protège l'interface pendant le jeu :

- les réglages sont **bloqués à la souris** (barres, cases, menus, cadenas, voyants) ; les **messages Max passent toujours** ;
- SAUVER, RENOMMER, SUPPR. et le changement de fichier sont désactivés ;
- l'en-tête affiche en grand le numéro et le nom du preset courant, et le suivant.

| Touche | Effet |
|---|---|
| chiffres puis Entrée | rappelle le preset de ce numéro (`21.5` accepté) |
| Espace ou → | preset suivant |
| ← | preset précédent |
| Échap | efface la saisie en cours, sinon annule le dernier rappel |
| retour arrière | efface le dernier chiffre tapé |

Le clavier arrive par `[key]` → `[prepend typed]` (le message `key` est réservé au `[v8ui]`).

## Messages Max

Par `[s to_sig_interface]`, à la manière de spat5. Les noms de paramètres sont ceux de la [référence des paramètres](#reference-des-parametres), en minuscules ; une faute de frappe est signalée avec le nom le plus proche (« voulais-tu… »).

### Paramètres

| Message | Effet |
|---|---|
| `/<alias>/<param> <valeur>` | règle le paramètre, comme à la souris (exemple : `/head_ypr/yawon 0.4`) |
| `/<alias>/<page>/<param> <valeur>` | idem, la page est facultative (`/head_ypr/seuils/yawon 0.45`) |
| `/<alias>/<menu> <nom ou numéro>` | choix d'un menu, par son nom, son libellé ou son index (`/baguette_stroke/signal wrist`) |
| `/<alias>/<param> get` | renvoie la valeur actuelle par la sortie 1 |
| `/<alias>/<param> ramp <cible> <ms>` | rampe vers la cible (nombres seulement) |
| `/<alias>/<param> stop` | arrête la rampe |
| `/<alias>/<param> default` | revient à la valeur par défaut du code |
| `/<alias>/<param> lock` · `unlock` | verrouille, déverrouille |
| `/<alias>/<bouton>` | appuie sur un bouton (`/head_ypr/calibrate`, `/body3d/printnames`) |
| `/<alias>/mute 1` · `0` | coupe, rétablit l'envoi OSC du script |
| `/dump` | toutes les valeurs par la sortie 1 |
| `/info` | état par la sortie 2 (connexion, versions, empreinte, nombres de scripts et de paramètres) |
| `/describe` | redemande le schéma (comme RELIRE) |

Chaque fiche de la [référence des paramètres](#reference-des-parametres) se termine par un **extrait Max** prêt à copier : un message par paramètre réglable, relié à `[s to_sig_interface]`.

### Presets et concert

| Message | Effet |
|---|---|
| `/preset/save <nom> <portée>` | sauve ; portée `page`, `script` ou `all` (sans portée : celle choisie dans la barre) |
| `/preset/recall <nom ou numéro>` | rappelle |
| `/preset/undo` | annule le dernier rappel |
| `/preset/next` · `/preset/prev` · `/preset/first` | suivant, précédent, premier (par numéros) |
| `/preset/number <nom> <numéro>` | donne un numéro ; `none` le retire |
| `/preset/rename <ancien> <nouveau>` · `/preset/delete <nom>` | renomme, efface |
| `/preset/list` | liste par la sortie 2 (`preset_item <numéro> <nom> <portée>` … `presets_end <nombre>`) |
| `/preset/file <nom>` | change de fichier (créé s'il n'existe pas) |
| `/preset/scope <portée>` | portée de SAUVER : `page`, `script` ou `all` |
| `/preset/verify 1` · `0` | contrôle après rappel, actif ou coupé |
| `/concert 1` · `0` | mode concert, actif ou coupé |

### Affichage

| Message | Effet |
|---|---|
| `theme ambre` · `vert` · `cyan` | couleur de l'afficheur (ambre par défaut) |
| `brightness <0.2 à 1>` | luminosité des lettres |
| `glow <0 à 7>` | halo des chiffres, barres et voyants (0 = coupé) ; pas de halo sur les textes |
| `select <alias> [page]` | affiche un script, une page |

Thème, luminosité, halo, portée, verrous, fichier de presets et dernière page affichée sont gardés dans `sig_tdparams_config.json` (hors du dépôt).

### Sorties du `[v8ui]`

| Sortie | Contenu |
|---|---|
| 0 | vers TouchDesigner (`spat5.osc.udpsend`, port 10305) |
| 1 | chaque changement, d'où qu'il vienne : `/<alias>/<param> <valeur>`, et les réponses à `get` et `/dump` |
| 2 | infos et erreurs : `connected 0` ou `1`, `schema`, `schema_incomplete`, `saved`, `recalled`, `checked`, `concert`, `info …`, `error …` |

La sortie 1 permet de suivre un réglage ailleurs dans le patch : `[route /head_ypr/yawon]` après la sortie 1 donne la valeur à chaque changement.

## Protocole OSC

Pour qui veut écrire son propre client. TouchDesigner → Max sur le port **10306**, Max → TouchDesigner sur le port **10305**. Les noms de paramètres partent en minuscules et sont acceptés sans tenir compte des majuscules. Aucune chaîne vide n'est envoyée : `-` la remplace.

### TouchDesigner → Max

| Message | Sens |
|---|---|
| `/td/hello <version>` | le pont démarre (ou reprend) |
| `/td/ping <empreinte> <nb scripts> <version>` | toutes les 2 s ; l'empreinte change quand les scripts ou leurs paramètres changent |
| `/td/schema/begin <empreinte> <nb scripts> <nb params> <version>` | début du schéma |
| `/td/schema/script <alias> <opérateur> <nb params> <bypass 0/1>` | un script |
| `/td/schema/par <alias> <param> <style> <page> <libellé> <défaut> <valeur> <min> <max> <clampmin> <clampmax> <drapeaux> <n> <noms…> <libellés…>` | un paramètre ; `n` noms et libellés de menu à la fin |
| `/td/schema/end <empreinte> <nb scripts> <nb params>` | fin du schéma, avec les nombres pour le contrôle |
| `/td/value <alias> <param> <valeur>` | une valeur a changé dans TouchDesigner, ou correction après un réglage refusé ou limité |
| `/td/state <alias> bypass <0/1>` | bypass de l'opérateur |
| `/td/checked <alias> <nb rattrapées> <nb contrôlées>` | réponse au contrôle après rappel |
| `/td/error <code> <détail…>` | erreur (script ou paramètre inconnu, valeur refusée, lecture seule…) |

Drapeaux : `p` = entre dans les presets, `l` = verrouillé d'office, `r` = lecture seule, `-` = aucun. Le schéma part par paquets de 12 messages par image de TouchDesigner, pour ne pas saturer l'UDP.

### Max → TouchDesigner

| Message | Sens |
|---|---|
| `/td/describe` | demande le schéma complet |
| `/td/set <alias> <param> <valeur…>` | règle un paramètre (menu : nom ou index) |
| `/td/pulse <alias> <param>` | appuie sur un bouton |
| `/td/recall <alias> <param> <valeur> <param> <valeur> …` | plusieurs valeurs d'un script |
| `/td/get <alias> <param>` | demande `/td/value` |
| `/td/dump` | demande toutes les valeurs |
| `/td/check <alias> <param> <valeur> …` | contrôle après rappel (20 paramètres au plus par message) |
| `/td/ping` | signe de vie de Max (pas de réponse) |

## Dépannage

**TD ABSENT alors que TouchDesigner tourne.** Le pont est-il en mode Perform ou Journal, et surveillé par un CHOP Execute ? « Afficher l'état » dit depuis quand la boucle n'est pas passée. Les ports sont-ils les bons (10305 / 10306) ? Le pont relance sa boucle tout seul à chaque message reçu de Max.

**Rien ne marche après la réouverture d'un `.toe`.** La mémoire du pont est sauvegardée avec le projet, mais l'horloge de TouchDesigner repart de zéro à chaque lancement : une heure enregistrée paraissait « dans le futur » et bloquait les pings. Le pont actuel l'oublie au démarrage : vérifier que le pont est à jour (champ Version de son panneau, à comparer au fichier du dépôt).

**INCOMPLET.** Des messages UDP du schéma se sont perdus (souvent quand la vidéo charge la machine). L'interface garde l'ancien schéma et redemande cinq fois ; ensuite, cliquer RELIRE.

**Rien n'arrive dans Max, ou des messages « FullPacket ».** Il manque `[routepass FullPacket]` → `[spat5.osc.iter]` entre `spat5.osc.udpreceive` et le `[v8ui]`.

**Deux patchs ouverts.** Un seul objet peut écouter le port 10306 : fermer l'autre patch.

**Une valeur ne bouge pas.** Elle est verrouillée (cadenas plein), ou l'interface est en mode concert, ou le paramètre est en lecture seule. Le message en bas le dit.

**Après Setup Parameters, les réglages sont revenus aux défauts.** Setup Parameters remet les valeurs par défaut du code : rappeler un preset TOUT, ou reporter d'abord ses réglages dans le code. Rechoisir aussi l'OSC Out DAT du script (`oscout2`).

**Un script n'apparaît pas.** Il n'a pas d'alias dans `bridge_alias` (statut « à décider »), il est plus profond que « Profondeur de recherche », ou il est dans le COMP `archives` (toujours ignoré). Statut « introuvable » : l'opérateur a été renommé ou supprimé.

## Référence des paramètres {#reference-des-parametres}

Une page par script, sous son alias. Pour chaque paramètre : son libellé, son nom dans les messages Max, sa valeur par défaut et sa plage (lues dans le code), ce qu'il fait, quand et dans quel sens le changer, et ce que les tests ont montré. Les valeurs par défaut sont celles du code ; les valeurs réglées dans le patch peuvent différer (les presets les gardent).

<!-- parametres -->
