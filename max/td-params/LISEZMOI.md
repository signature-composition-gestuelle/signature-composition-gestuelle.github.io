# td-params · régler les scripts TouchDesigner depuis Max

Interface Max (`[v8ui]`) qui lit automatiquement les paramètres des scripts TouchDesigner, les affiche en style afficheur LED, les règle dans les deux sens et les range en presets. Elle fonctionne avec le pont `touchdesigner/00_bridge.py`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `sig_tdparams.maxpat` | le patch à ouvrir |
| `sig_tdparams.js` | l'interface (`[v8ui]`, Max 9) |
| `presets/sig_presets_<nom>.json` | les presets, un fichier par pièce (`defaut` au départ) |
| `sig_tdparams_config.json` | créé au premier lancement : dernier fichier de presets, thème, luminosité, glow, verrous, dernière page affichée (hors du dépôt) |

Le numéro de version du patch est écrit dans un commentaire en bas du patch ; celui de l'interface en bas à droite de l'interface ; celui du pont dans son panneau (champ Version).

## Installation

1. **TouchDesigner** : un Script CHOP (par exemple `script_bridge`) dans `/project1`, coller `00_bridge.py` dans son DAT de callbacks, Setup Parameters. Le surveiller avec un CHOP Execute (Value Change). Le pont crée lui-même `bridge_alias`, `bridge_extra`, `bridge_oscin` (port 10305) et `bridge_oscout` (port 10306).
2. Dans `bridge_alias`, donner un alias aux scripts à exposer (les autres restent « à décider »). Dans `bridge_extra`, les paramètres natifs (par défaut les seuils de MediaPipe).
3. Passer le mode du pont sur **Perform** (ou Journal pour voir passer les messages dans le Textport).
4. **Max** : ouvrir `sig_tdparams.maxpat` depuis ce dossier (il trouve le script à côté). Un seul patch à la fois : le port 10306 ne peut être écouté que par un objet. Il faut le package **spat5** (`spat5.osc.udpreceive`, `spat5.osc.udpsend`, `spat5.osc.iter`).

## Ce qui circule

- TD → Max (10306) : `/td/ping` toutes les 2 s, le schéma (`/td/schema/begin|script|par|end`, envoyé par paquets de 12 messages par image, avec le nombre de scripts et de paramètres pour le contrôle), `/td/value` quand une valeur change dans TD, `/td/state` (bypass), `/td/checked`, `/td/error`.
- Max → TD (10305) : `/td/describe`, `/td/set`, `/td/pulse`, `/td/check` (contrôle après rappel), au plus 16 messages par tour de 33 ms.
- Les bundles OSC (FullPacket) sont dégroupés par `[routepass FullPacket]` → `[spat5.osc.iter]`.

## Messages Max (à la spat5, par `[s to_sig_interface]`)

- `/<alias>/<param> <valeur>` (la page est facultative : `/<alias>/<page>/<param>`), `get`, `ramp <cible> <ms>`, `stop`, `default`, `lock`, `unlock`
- `/<alias>/<bouton>` · `/<alias>/mute 0|1` (coupe l'envoi OSC d'un script)
- `/preset/save <nom> page|script|all` · `/preset/recall <nom ou numéro>` · `/preset/undo` · `/preset/delete` · `/preset/rename` · `/preset/number <nom> <n|none>` · `/preset/next` · `/preset/prev` · `/preset/first` · `/preset/list` · `/preset/file <nom>` · `/preset/scope` · `/preset/verify 0|1`
- `/concert 0|1` · `/dump` · `/info` · `/describe` · `theme ambre|vert|cyan` · `brightness 0.2…1` · `glow 0…7` · `select <alias> [page]`

## Souris et clavier

Glisser sur une barre (Maj = fin) · Alt-clic = valeur par défaut · double-clic = taper une valeur · cadenas = verrou (un paramètre verrouillé ne se règle plus depuis Max ni par les presets) · clic sur le voyant d'un script = couper / rétablir son envoi. En mode concert : numéro + Entrée, Espace ou → = suivant, ← = précédent, Échap = annuler le dernier rappel.
