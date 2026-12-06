# Chaîne et conventions

Ce qui vaut pour tous les scripts.

## Chaîne

La chaîne actuelle. D'autres capteurs (centrales inertielles, piézos) ou d'autres logiciels peuvent s'y brancher : tout passe par des messages OSC.

<!-- chaine -->

- **Cadence** : 21 à 25 nouvelles données par seconde (outil `mp_rate`). Les scripts mesurent le temps réel entre deux données : ils fonctionnent aussi à 60 Hz.
- **Latence** geste → son : environ 250 à 400 ms, surtout dans la chaîne vidéo. Les scripts n'ajoutent que 20 à 50 ms.
- **Envois** : les scripts du corps (02, 03, 05) envoient à chaque cuisson de TouchDesigner (souvent 60 fois par seconde, valeurs répétées entre deux données) ; les scripts récents (09, 10, 11, 12) à chaque nouvelle donnée ou à chaque événement.

## Données de MediaPipe

- `landmarks` : coordonnées image normalisées (origine en haut à gauche).
- `worldLandmarks` : 3D en mètres. La pose est centrée sur les hanches ; **chaque main est centrée sur elle-même** (inutilisable pour une distance entre les deux mains).
- La `visibility` des mains vaut toujours 0 : utiliser le score de `handedness`.
- Ordre des 33 points de la pose : 0 nez … 11/12 épaules, 13/14 coudes, 15/16 poignets, 23/24 hanches… Mains : 0 poignet, puis 4 points par doigt (pouce 1-4 … auriculaire 17-20).

## Repères

- **Coordonnées image corrigées** (01) : x inchangé, y = (1 − y) × 720/1280. Donc x ∈ [0, 1], y ∈ [0, 0.5625], origine en bas à gauche, même unité sur les deux axes.
- **Repère du corps 2D** (02) : origine = moyenne des épaules et des hanches, unité = moyenne des deux diagonales du tronc (lissée), miroir de x activé.
- **Repère du tronc 3D** (03) : X vers la gauche de la personne, Y vers le haut le long du buste, Z vers l'avant ; gauche et droite anatomiques.

## Mains

MediaPipe range les mains dans un ordre qui change : on les trie par `handedness`. **h1 = main gauche, h2 = main droite.** Vérifier une fois avec la main droite seule ; sinon cocher « Inverser gauche/droite ».

## Miroir

Ne plus le changer une fois des modèles enregistrés (postures, tracés) : il inverse le sens des gestes.
