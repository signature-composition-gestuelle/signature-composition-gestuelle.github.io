# À propos

SigNature est un projet de recherche du [CIMME](https://hesge.ch/hem/la-hem/campus/centre-interdisciplinaire-les-musiques-medias-experimentaux-cimme) (Centre interdisciplinaire pour les musiques et médias expérimentaux) de la HEM (Haute école de musique de Genève), mené par [Gilbert Nouno](https://hem.hesge.ch/la-hem/annuaire/gilbert-nouno) (recherche, design, composition), en collaboration avec [Philippe Spiesser](https://hem.hesge.ch/la-hem/annuaire/philippe-spiesser) (interprétation) et [Alexander Vert](https://ensembleflashback.fr/ensemble-flashback/artistes/) (compositeur invité).

SigNature propose un environnement de création ouvert (*open framework*) aux artistes qui souhaitent faire du geste un moteur de la composition musicale et multimédia.

## Le projet

Le geste y est à la fois matériau et conduite de la musique : postures du corps, mouvements de la tête, formes et ouverture des mains, frappes, tracés dans l'air. Certains gestes sont **reconnus** (une posture, une figure tracée) et déclenchent un changement ; d'autres sont **suivis en continu** et conduisent le son.

Le principe de composition : la forme repose sur les gestes sûrs (postures, tête, main ouverte ou fermée, flux), l'expression sur les gestes imparfaits (frappe, tracé) ; les transitions sont doublement confirmées, une sortie de secours est toujours prévue, et l'écriture tient compte du retard de la chaîne.

## Les outils

La chaîne actuelle détecte le corps et les mains avec MediaPipe dans TouchDesigner, y reconnaît les figures tracées ($1), et envoie le tout en OSC à Max, où se font la reconnaissance des postures (FluCoMa) et le son. Elle n'en dépend pas : d'autres capteurs (centrales inertielles R-IoT, piézos) ou d'autres logiciels peuvent s'y brancher, puisque tout passe par des messages OSC documentés ici.

Ce site documente les scripts et les patchs, ce qu'ils mesurent et ce qu'ils envoient, pour pouvoir les reprendre, les faire évoluer et les partager.

## Partenaires

HEM Genève · CIMME · [Flashback 66](https://ensembleflashback.fr/) · IRMAS (Institut de recherche en musique et arts de la scène).

SigNature prolonge les recherches sur le geste du percussionniste menées à la HEM avec le projet GeKiPe (Geste, Kinect et Percussion), initié par Philippe Spiesser.

## Remerciements et outils tiers

- [MediaPipe](https://ai.google.dev/edge/mediapipe) (Google, licence Apache 2.0).
- [mediapipe-touchdesigner](https://github.com/torinmb/mediapipe-touchdesigner), plugin de Torin Blankensmith et Dom Scott (licence MIT).
- [FluCoMa](https://www.flucoma.org) pour l'apprentissage automatique dans Max.
- TouchDesigner (Derivative) et Max (Cycling '74).

## Licences

Le code (scripts TouchDesigner, patchs et scripts Max) est sous [licence MIT](https://github.com/signature-composition-gestuelle/signature-composition-gestuelle.github.io/blob/main/LICENSE) ; les textes de ce site sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr). Sources : [github.com/signature-composition-gestuelle](https://github.com/signature-composition-gestuelle/signature-composition-gestuelle.github.io).
