# Le générateur du site

`python3 _atelier/build.py . _site` construit le site dans `_site/`.

- `site/scripts.yaml` : une entrée par script (résumé, entrées, sorties CHOP, messages OSC valeur par valeur, notes). Le total des valeurs de chaque message est vérifié.
- Le tableau des réglages de chaque script est lu dans son `.py` (fonction `onSetupParameters`) : il suit le code tout seul.
- `site/pages/*.md` : les pages de texte (démarrer, conventions, tests, patch).
- La publication se fait par GitHub Actions à chaque dépôt (`.github/workflows/pages.yml`).

Pour une version anglaise plus tard : dupliquer `site/pages/` et les textes de `scripts.yaml` (champs `_en`), et construire dans `_site/en/`.
