# hands_open
# Type : Script CHOP — coller dans son DAT de callbacks.
# Entrée : le DAT hand_results.
# Ouverture de chaque main par les angles de flexion des doigts (worldLandmarks, 3D),
#   lissée, avec un état fermé/ouvert à hystérésis ; distance entre les bouts des auriculaires.
# Sortie CHOP : 1 échantillon :
#   left_open left_closed left_present right_open right_closed right_present
#   pinky_dist pinky_dist_norm pinky_ok
#   open : 0 poing -> 1 main grande ouverte (mesure géométrique, pas une probabilité)
#   closed : 1 sous CLOSE_T, 0 au-dessus de OPEN_T, inchangé entre les deux
#   pinky_dist : en largeurs d'image ; pinky_dist_norm : en tailles de paume
# Ne lire closed que si present = 1.
# Version du 25.10.2026.

import json, math

SOURCE    = 'MediaPipe/hand_results'
MIN_SCORE = 0.5
SWAP      = False    # True pour inverser gauche et droite
CLOSE_T   = 0.35     # passe à "fermée" sous ce seuil
OPEN_T    = 0.55     # repasse à "ouverte" au-dessus de ce seuil
SMOOTH    = 0.5      # 0 = aucun lissage, proche de 1 = très lisse
FIST_DEG  = 220.0    # flexion moyenne considérée comme un poing complet

# (MCP, PIP, DIP, TIP) pour index, majeur, annulaire, auriculaire
FINGERS = [(5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16), (17, 18, 19, 20)]
PINKY_TIP, WRIST, MIDDLE_MCP = 20, 0, 9

def _vec(a, b):
    return (b['x'] - a['x'], b['y'] - a['y'], b['z'] - a['z'])

def _angle(u, v):
    nu = math.sqrt(u[0]**2 + u[1]**2 + u[2]**2)
    nv = math.sqrt(v[0]**2 + v[1]**2 + v[2]**2)
    if nu < 1e-9 or nv < 1e-9:
        return 0.0
    d = (u[0]*v[0] + u[1]*v[1] + u[2]*v[2]) / (nu * nv)
    return math.degrees(math.acos(max(-1.0, min(1.0, d))))

def _openness(h):
    total = 0.0
    for mcp, pip, dip, tip in FINGERS:
        total += _angle(_vec(h[0],   h[mcp]), _vec(h[mcp], h[pip]))
        total += _angle(_vec(h[mcp], h[pip]), _vec(h[pip], h[dip]))
        total += _angle(_vec(h[pip], h[dip]), _vec(h[dip], h[tip]))
    bend = total / len(FINGERS)
    return 1.0 - max(0.0, min(1.0, bend / FIST_DEG))

def _img(p, ratio):
    # coordonnées image corrigées : origine en bas à gauche, unité = largeur
    return (p['x'], (1.0 - p['y']) * ratio)

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    st = scriptOp.storage.get('state', {})

    try:
        data = json.loads(op(SOURCE).text)
    except Exception:
        data = {}
    res   = data.get('gestureResults', {})
    world = res.get('worldLandmarks', [])
    img   = res.get('landmarks', [])
    hands = res.get('handedness') or res.get('handednesses') or []
    r     = data.get('resolution', {})
    ratio = r.get('height', 720) / r.get('width', 1280)

    # Associe chaque main à son côté : (worldLandmarks, landmarks image)
    found = {}
    for i, hand in enumerate(world):
        if i >= len(hands) or not hands[i] or len(hand) != 21:
            continue
        if i >= len(img) or len(img[i]) != 21:
            continue
        cat = hands[i][0]
        if cat.get('score', 0) < MIN_SCORE:
            continue
        side = cat.get('categoryName', '').lower()
        if SWAP:
            side = {'left': 'right', 'right': 'left'}.get(side, side)
        if side in ('left', 'right') and side not in found:
            found[side] = (hand, img[i])

    # Ouverture / fermeture de chaque main
    for side in ('left', 'right'):
        s = st.get(side, {'open': 1.0, 'closed': 0.0})
        if side in found:
            raw = _openness(found[side][0])
            s['open'] = SMOOTH * s['open'] + (1.0 - SMOOTH) * raw
            if s['open'] < CLOSE_T:
                s['closed'] = 1.0
            elif s['open'] > OPEN_T:
                s['closed'] = 0.0
            present = 1.0
        else:
            present = 0.0
        st[side] = s
        scriptOp.appendChan(side + '_open')[0]    = s['open']
        scriptOp.appendChan(side + '_closed')[0]  = s['closed']
        scriptOp.appendChan(side + '_present')[0] = present

    # Distance entre les bouts des auriculaires (coordonnées image : les worldLandmarks
    # des mains sont centrés sur chaque main, donc inutilisables pour une distance entre mains)
    pk = st.get('pinky', {'dist': 0.0, 'norm': 0.0})
    pinky_ok = 'left' in found and 'right' in found
    if pinky_ok:
        L, R = found['left'][1], found['right'][1]
        lx, ly = _img(L[PINKY_TIP], ratio)
        rx, ry = _img(R[PINKY_TIP], ratio)
        dist = math.hypot(lx - rx, ly - ry)

        def hand_size(h):
            wx, wy = _img(h[WRIST], ratio)
            mx, my = _img(h[MIDDLE_MCP], ratio)
            return math.hypot(wx - mx, wy - my)
        size = 0.5 * (hand_size(L) + hand_size(R))

        pk['dist'] = dist
        pk['norm'] = dist / size if size > 1e-6 else pk['norm']
    st['pinky'] = pk

    scriptOp.appendChan('pinky_dist')[0]      = pk['dist']
    scriptOp.appendChan('pinky_dist_norm')[0] = pk['norm']
    scriptOp.appendChan('pinky_ok')[0]        = 1.0 if pinky_ok else 0.0

    scriptOp.storage['state'] = st
    return
