# vimu-sampler · jouer des sons avec la rotation des mains

Chaque main fait tourner un son avec la rotation mesurée par le script TouchDesigner `11_virtual_imu` (messages `/vimu/<capteur>`, 22 valeurs). Tous les réglages, le moniteur, les presets et la banque de sons sont dans un panneau (`[v8ui]`, Max 9). Description et historique dans le sous-patch `[p readme]` de chaque patch ; documentation : https://signature-composition-gestuelle.github.io/patch/vimu-sampler/

## Deux versions

| Patch | Panneau | Pour quoi |
|---|---|---|
| `vimu-sampler-mono.maxpat` | `vimu_panel.js` | un son par main |
| `vimu-sampler-multi.maxpat` | `vimu_panel3.js` | pour chaque main : un son fixe, ou une grille de sons (A ou B) devant soi ; la case où le geste commence choisit le son |

Ne pas ouvrir les deux en même temps : ils partagent `vimu_panel_config.json`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `vimu_panel.js`, `vimu_panel3.js` | le panneau : logique des deux voix, interface, presets, banque de sons (et grilles pour le second) |
| `vimu-voix.maxpat` | l'audio d'une voix (`groove~`, volume, panoramique) ; argument = panoramique de 0 à 1 |
| `presets/vimu_presets_<pièce>.json` | une pièce : ses presets et sa banque de sons (créé et mis à jour par le panneau) |
| `vimu_panel_config.json` | créé au premier lancement, propre à la machine : dernier état, lieux de sons, thème (hors du dépôt) |

## Démarrer

1. Envoyer les données de virtual_imu dans Max sur `[s vimu_l_palm]`, `[s vimu_r_palm]` (et `vimu_l_index`, `vimu_r_index` si besoin). Pour les grilles : la liste `/body3d/feat` du script `03_body3d_feat` (25 valeurs) sur `[s vimu_body3d]`.
2. Ouvrir le patch, glisser un ou plusieurs dossiers de sons sur le cadre à gauche : ils entrent dans la banque de la pièce et se chargent.
3. Aux ouvertures suivantes, cliquer sur **CHARGER** (rien ne se charge tout seul).
4. Choisir le mode de chaque main (BOUTON, ARCHET, DÉCLENCH.), le son, régler, puis **SAUVER** un preset.

## Bon à savoir

- Un son absent (non chargé ou introuvable) rend la voix muette, signalée en rouge : jamais un autre son à sa place.
- La pièce (case FICHIER en bas à droite) garde ses presets et sa banque. Si un dossier a bougé (autre machine, disque renommé) : fenêtre BANQUE › RELOCALISER.
- Rappeler un preset ou changer de pièce à la souris demande une confirmation si les réglages n'ont pas été sauvés ; les messages du patch ne sont jamais bloqués.
- Les messages acceptés par le panneau sont listés en tête de `vimu_panel.js` et `vimu_panel3.js` (`/gauche/vmax 1`, `/preset/recall 3`, `/banque/charger`, `/grille/a/case 2 1 nom.wav`…).
