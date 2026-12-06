# hands_table
# Type : Script DAT — brancher le DAT hand_results sur son entrée, coller dans son DAT de callbacks.
# Affiche hand_results en tableau : une ligne par point (21 par main), avec côté, geste reconnu,
#   coordonnées image (x y z) et worldLandmarks (wx wy wz). Outil d'observation : à désactiver ensuite.
# Version du 28.10.2026.

import json

# Noms des 21 points de la main, dans l'ordre de MediaPipe
HAND_POINTS = [
    'wrist',
    'thumb_cmc', 'thumb_mcp', 'thumb_ip', 'thumb_tip',
    'index_mcp', 'index_pip', 'index_dip', 'index_tip',
    'middle_mcp', 'middle_pip', 'middle_dip', 'middle_tip',
    'ring_mcp', 'ring_pip', 'ring_dip', 'ring_tip',
    'pinky_mcp', 'pinky_pip', 'pinky_dip', 'pinky_tip',
]

def _r(v):
    return round(v, 4)    # 4 décimales, pour la lisibilité

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.appendRow(['hand', 'side', 'side_score', 'gesture', 'gesture_score',
                        'idx', 'point', 'x', 'y', 'z', 'wx', 'wy', 'wz'])
    if not scriptOp.inputs:
        return
    try:
        res = json.loads(scriptOp.inputs[0].text).get('gestureResults', {})
    except Exception:
        scriptOp.appendRow(['JSON invalide'])
        return

    lms      = res.get('landmarks', [])
    world    = res.get('worldLandmarks', [])
    hands    = res.get('handedness') or res.get('handednesses') or []
    gestures = res.get('gestures', [])

    if not lms:
        scriptOp.appendRow(['aucune main'])
        return

    for h, hand in enumerate(lms):
        side  = hands[h][0] if h < len(hands) and hands[h] else {}
        gest  = gestures[h][0] if h < len(gestures) and gestures[h] else {}
        whand = world[h] if h < len(world) else []
        for i, p in enumerate(hand):
            w = whand[i] if i < len(whand) else {}
            scriptOp.appendRow([
                h,
                side.get('categoryName', '?'), _r(side.get('score', 0)),
                gest.get('categoryName', '?'), _r(gest.get('score', 0)),
                i, HAND_POINTS[i] if i < len(HAND_POINTS) else '?',
                _r(p['x']), _r(p['y']), _r(p['z']),
                _r(w.get('x', 0)), _r(w.get('y', 0)), _r(w.get('z', 0)),
            ])
    return
