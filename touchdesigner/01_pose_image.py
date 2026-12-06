# pose_image (dans le patch : script_pose_en_coord_image)
# Type : Script CHOP — coller dans son DAT de callbacks.
# Entrée : le DAT pose_results du composant MediaPipe (JSON).
# Sortie CHOP : 33 échantillons (un par point du squelette, ordre MediaPipe),
#   canaux x, y, z, visibility.
#   x = x MediaPipe (fraction de la largeur), y = (1 - y) * hauteur/largeur,
#   donc x dans [0, 1] et y dans [0, 0.5625] pour une image 16:9, origine en bas à gauche.
#   z inchangé.
# Ensuite : Filter CHOP en One Euro, Filter per Sample = On (sur x y z seulement).
# Caméra orthographique du rendu : Ortho Width 1, Translate (0.5, 0.5 * 720/1280).
# Version du 25.10.2026.

import json

SOURCE = 'MediaPipe/pose_results'   # chemin vers le DAT contenant le JSON de pose

def onCook(scriptOp):
    scriptOp.clear()
    try:
        data = json.loads(op(SOURCE).text)
    except Exception:
        return

    poses = data.get('poseResults', {}).get('landmarks', [])
    if not poses:
        return
    pts = poses[0]   # première personne

    res = data.get('resolution', {})
    ratio = res.get('height', 720) / res.get('width', 1280)   # 720/1280 = 0.5625

    scriptOp.numSamples = len(pts)
    cx = scriptOp.appendChan('x')
    cy = scriptOp.appendChan('y')
    cz = scriptOp.appendChan('z')
    cv = scriptOp.appendChan('visibility')

    for i, p in enumerate(pts):
        cx[i] = p['x']                    # inchangé (fraction de la largeur)
        cy[i] = (1.0 - p['y']) * ratio    # inversion puis passage à l'échelle de la largeur
        cz[i] = p['z']                    # inchangé (déjà à l'échelle de la largeur)
        cv[i] = p.get('visibility', 1)
    return
