# Résultats des tests et décisions

## Frappes de baguette (frappes_test1 à 5)

- Le signal le plus fiable est l'**inclinaison du pouce** (doigts repliés, pouce tendu posé dessus, prise hybride, mains nues).
- Réglages retenus : descente 30 °/s, vitesse min 100 °/s, amplitude min 12°, intervalle min 120 ms, arrêt relatif 0.25, intensité 1 à 800 °/s, tolérance de perte 300 ms.
- La main est souvent perdue au point le plus rapide (flou) : améliorer l'éclairage et la vitesse d'obturation.
- La posture se mesure par la pliure des doigts seulement, maintenue 300 ms (le pouce se mesure mal).
- Rejet des rotations de la main : cohérence paume/pouce ≥ 0.3 et redressement de la paume ≤ 20°. La rotation autour de l'avant-bras n'est pas discriminante : ignorée (180).
- Déclenchement anticipé possible (gain de 50 à 200 ms), au prix d'une intensité sous-estimée.
- Pour un jeu rythmique serré, la caméra reste trop lente : capteur rapide (piézo, R-IoT) pour l'instant de frappe, MediaPipe pour qualifier le geste.

## Tracés (unistroke) et formes

- Le score de $1 n'est pas une probabilité ; un bon tracé donne 0.90 à 0.95. Seuils : `reject` ≈ 0.88, `minmargin` ≈ 0.05.
- Le MLP de FluCoMa est très sûr de lui, même sur des gestes inconnus. $1 sert de garde-fou (le geste est-il connu ?), le MLP choisit la classe (score ≥ 0.75).
- Écart entre la 1re et la 2e classe ≥ 0.3 : critère simple « au-dessus et seul ».
- Pour 20 à 30 gestes : des gestes très distincts, des sous-ensembles de 4 à 8 actifs par section, environ 10 tracés réels par geste, MLP `64 32`, une matrice de confusion tôt.
- `npoints` : 32, ou 48 à 64 pour des figures complexes.

## Postures

- Standardiser (`fluid.robustscale~` ou `fluid.standardize~`) et retirer les visibilités du dataset.
- Une posture reconnue en continu peut être un simple point de passage : la valider sur un petit arrêt (script 12, `/body/still`).
