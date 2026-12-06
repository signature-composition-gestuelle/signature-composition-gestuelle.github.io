# SigNature

Détection du geste avec MediaPipe dans TouchDesigner, envoi en OSC (Open Sound Control) vers Max 9, pour des pièces de musique étendue : postures, tête, mains, frappes, tracés, capteurs virtuels.

**Documentation : https://signature-composition-gestuelle.github.io** (ce que chaque script envoie, réglages, référence OSC).

## Contenu

| Dossier | Contenu |
|---|---|
| `touchdesigner/` | scripts Python à coller dans les Script CHOP / DAT (00 à 15) et petits outils (`outils/`) |
| `max/` | `td-params/` (interface de réglage des scripts) et `vimu-sampler/` (sampler piloté par les capteurs virtuels) |
| `site/`, `_atelier/` | sources et générateur du site de documentation |

## Chaîne technique

- TouchDesigner (macOS), avec le plugin [mediapipe-touchdesigner](https://github.com/torinmb/mediapipe-touchdesigner) de Torin Blankensmith et Dom Scott (à installer séparément, il n'est pas inclus ici).
- Source vidéo NDI, 1280 × 720.
- Max 9 pour la réception OSC, la reconnaissance et le son.

Chaque script se colle dans le DAT de callbacks d'un Script CHOP, puis **Setup Parameters**. L'OSC Out DAT se choisit dans le panneau de paramètres du script (page OSC). Le détail de chaque script et de ses messages OSC est sur [le site](https://signature-composition-gestuelle.github.io).

## Licences

- Code (scripts TouchDesigner, patchs et scripts Max) : [MIT](LICENSE).
- Documentation (textes, pages du site) : [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr).

© 2026 Gilbert Nouno
