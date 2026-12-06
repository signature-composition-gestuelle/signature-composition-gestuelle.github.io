# hands_points_feat
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Entrée : le DAT hand_results.
# h1 = main gauche, h2 = main droite (tri par handedness ; l'ordre brut de MediaPipe change).
# Sortie CHOP : 1 échantillon, 202 canaux :
#   points (132) : h1:<point>:x (21), puis :y (21), puis :z (21), h1:Leftness h1:Rightness h1:valid, idem h2
#     coordonnées image corrigées : x, (1 - y) * ratio, z
#   features de forme (70) : h1:f:... (35 par main, worldLandmarks 3D), voir FEATURES ci-dessous
# OSC : /hands (132 valeurs) et /hands/feat (70 valeurs).
# Pour retrouver x y z en 21 échantillons : Select "h1:*:x h1:*:y h1:*:z", puis
#   Shuffle "Sequence Every N Channels" N = 21, puis Rename "* -> x y z".
# Version du 28.10.2026.
#
# FEATURES (par main, 34 + valid) :
#   15 pliures (*_bend, 0 = tendu), 4 écartements (spread_*), 5 bouts de doigts -> paume
#   (*_tip_palm), 4 pincements pouce -> doigt (pinch_*), 6 orientation (palm_n*, dir_*).
#   Distances divisées par la taille de la paume (poignet -> base du majeur).
#   Forme seule : les 28 premières ; forme + orientation : les 34. valid n'est pas une feature.

import json, math

HAND_POINTS = [
    'wrist',
    'thumb_cmc', 'thumb_mcp', 'thumb_ip', 'thumb_tip',
    'index_finger_mcp', 'index_finger_pip', 'index_finger_dip', 'index_finger_tip',
    'middle_finger_mcp', 'middle_finger_pip', 'middle_finger_dip', 'middle_finger_tip',
    'ring_finger_mcp', 'ring_finger_pip', 'ring_finger_dip', 'ring_finger_tip',
    'pinky_mcp', 'pinky_pip', 'pinky_dip', 'pinky_tip',
]
SLOTS = ['h1', 'h2']

# Articulations (nom, a, b, c) : pliure mesurée au point b
JOINTS = [
    ('thumb_cmc', 0, 1, 2),    ('thumb_mcp', 1, 2, 3),     ('thumb_ip', 2, 3, 4),
    ('index_mcp', 0, 5, 6),    ('index_pip', 5, 6, 7),     ('index_dip', 6, 7, 8),
    ('middle_mcp', 0, 9, 10),  ('middle_pip', 9, 10, 11),  ('middle_dip', 10, 11, 12),
    ('ring_mcp', 0, 13, 14),   ('ring_pip', 13, 14, 15),   ('ring_dip', 14, 15, 16),
    ('pinky_mcp', 0, 17, 18),  ('pinky_pip', 17, 18, 19),  ('pinky_dip', 18, 19, 20),
]
# Écartement : angle entre les premiers segments de deux doigts voisins
SPREADS = [('thumb_index', (2, 3), (5, 6)), ('index_middle', (5, 6), (9, 10)),
           ('middle_ring', (9, 10), (13, 14)), ('ring_pinky', (13, 14), (17, 18))]
TIPS = [('thumb', 4), ('index', 8), ('middle', 12), ('ring', 16), ('pinky', 20)]
PALM = (0, 5, 9, 13, 17)

# ---------- paramètres ----------

def _float(page, name, label, default, lo, hi):
    p = page.appendFloat(name, label=label)[0]
    p.default = default
    p.val = default
    p.normMin = lo
    p.normMax = hi

def _toggle(page, name, label, default):
    p = page.appendToggle(name, label=label)[0]
    p.default = default
    p.val = default

def _str(page, name, label, default):
    p = page.appendStr(name, label=label)[0]
    p.default = default
    p.val = default

def onSetupParameters(scriptOp):
    scriptOp.destroyCustomPars()

    page = scriptOp.appendCustomPage('Hands')
    p = page.appendDAT('Source', label='DAT hand_results')[0]
    p.default = 'MediaPipe/hand_results'
    p.val = 'MediaPipe/hand_results'
    _float(page,  'Minscore',  'Score min (handedness)',      0.5, 0.0, 1.0)
    _toggle(page, 'Byside',    'h1 = gauche, h2 = droite',    True)
    _toggle(page, 'Swapsides', 'Inverser gauche/droite',      False)
    _toggle(page, 'Mirrorx',   'Miroir de x',                 False)
    _toggle(page, 'Holdlast',  'Garder la dernière position', True)

    page = scriptOp.appendCustomPage('OSC')
    p = page.appendDAT('Oscdat', label='DAT OSC Out')[0]
    p.default = 'oscout1'
    p.val = 'oscout1'
    _toggle(page, 'Oscsend',     'Envoyer les points',   True)
    _str(page,    'Oscaddress',  'Adresse points',       '/hands')
    _toggle(page, 'Featsend',    'Envoyer les features', True)
    _str(page,    'Feataddress', 'Adresse features',     '/hands/feat')
    page.appendPulse('Printnames', label='Afficher les noms OSC')
    return

# ---------- noms des canaux ----------

def _point_names(slot):
    names = []
    for axis in ('x', 'y', 'z'):
        names += [slot + ':' + p + ':' + axis for p in HAND_POINTS]
    return names + [slot + ':Leftness', slot + ':Rightness', slot + ':valid']

def _feat_names(slot):
    raw = ([j[0] + '_bend' for j in JOINTS]
           + ['spread_' + s[0] for s in SPREADS]
           + [t[0] + '_tip_palm' for t in TIPS]
           + ['pinch_' + t[0] for t in TIPS[1:]]
           + ['palm_nx', 'palm_ny', 'palm_nz', 'dir_x', 'dir_y', 'dir_z', 'valid'])
    return [slot + ':f:' + n for n in raw]

def onPulse(par):
    if par.name == 'Printnames':
        sop = par.owner
        print(sop.par.Oscaddress.eval(), ':', ' '.join(_point_names('h1') + _point_names('h2')))
        print(sop.par.Feataddress.eval(), ':', ' '.join(_feat_names('h1') + _feat_names('h2')))
    return

# ---------- géométrie 3D ----------

def _sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])

def _len(v):
    return math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2)

def _unit(v):
    n = _len(v)
    return (v[0] / n, v[1] / n, v[2] / n) if n > 1e-9 else (0.0, 0.0, 0.0)

def _cross(u, v):
    return (u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])

def _angle(u, v):
    nu, nv = _len(u), _len(v)
    if nu < 1e-9 or nv < 1e-9:
        return 0.0
    d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (nu * nv)
    return math.degrees(math.acos(max(-1.0, min(1.0, d))))

def _hand_features(world_hand):
    P = [(p['x'], p['y'], p['z']) for p in world_hand]
    f = []
    # Pliure : 0 = segment aligné (doigt tendu)
    for _, a, b, c in JOINTS:
        f.append((180.0 - _angle(_sub(P[a], P[b]), _sub(P[c], P[b]))) / 180.0)
    # Écartement entre doigts voisins
    for _, (a1, b1), (a2, b2) in SPREADS:
        f.append(min(_angle(_sub(P[b1], P[a1]), _sub(P[b2], P[a2])) / 90.0, 2.0))
    # Distances normalisées par la taille de la paume
    size = _len(_sub(P[9], P[0])) or 1e-6
    palm = tuple(sum(P[i][k] for i in PALM) / len(PALM) for k in range(3))
    for _, t in TIPS:
        f.append(_len(_sub(P[t], palm)) / size)
    for _, t in TIPS[1:]:
        f.append(_len(_sub(P[t], P[4])) / size)
    # Orientation : normale à la paume et direction poignet -> majeur
    f += list(_unit(_cross(_sub(P[5], P[0]), _sub(P[17], P[0]))))
    f += list(_unit(_sub(P[9], P[0])))
    return f

# ---------- calcul ----------

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    P_ = scriptOp.par
    S = scriptOp.storage
    last   = S.get('last', {})
    last_f = S.get('last_f', {})

    try:
        data = json.loads(P_.Source.eval().text)
    except Exception:
        data = {}
    res   = data.get('gestureResults', {})
    lms   = res.get('landmarks', [])
    world = res.get('worldLandmarks', [])
    hands = res.get('handedness') or res.get('handednesses') or []
    r     = data.get('resolution', {})
    ratio = r.get('height', 720) / r.get('width', 1280)

    # Mains acceptées selon le score de handedness
    detected = []
    for i, hand in enumerate(lms):
        if len(hand) != 21 or i >= len(hands) or not hands[i]:
            continue
        if i >= len(world) or len(world[i]) != 21:
            continue
        cat = hands[i][0]
        score = cat.get('score', 0.0)
        if score < P_.Minscore.eval():
            continue
        side = cat.get('categoryName', '').lower()
        if P_.Swapsides.eval():
            side = {'left': 'right', 'right': 'left'}.get(side, side)
        detected.append((side, score, hand, world[i]))

    # h1 = gauche, h2 = droite (ou ordre brut de MediaPipe)
    slots = {}
    if P_.Byside.eval():
        for d in detected:
            slot = {'left': 'h1', 'right': 'h2'}.get(d[0])
            if slot and slot not in slots:
                slots[slot] = d
    else:
        for slot, d in zip(SLOTS, detected):
            slots[slot] = d

    mirror = P_.Mirrorx.eval()
    hold   = P_.Holdlast.eval()
    vals, fvals = [], []

    for slot in SLOTS:
        d = slots.get(slot)
        if d:
            side, score, hand, whand = d
            # Points en coordonnées image (origine en bas à gauche)
            xs = [(1.0 - p['x']) if mirror else p['x'] for p in hand]
            ys = [(1.0 - p['y']) * ratio for p in hand]
            zs = [p['z'] for p in hand]
            feats = _hand_features(whand)
            last[slot], last_f[slot] = (xs, ys, zs), feats
            left = score if side == 'left' else 1.0 - score
            right = 1.0 - left
            valid = 1
        else:
            if hold and slot in last:
                xs, ys, zs = last[slot]
                feats = last_f.get(slot, [0.0] * 34)
            else:
                xs = ys = zs = [0.0] * 21
                feats = [0.0] * 34
            left = right = 0.0
            valid = 0

        pv = list(xs) + list(ys) + list(zs) + [left, right, valid]
        fv = list(feats) + [valid]
        for name, v in zip(_point_names(slot), pv):
            scriptOp.appendChan(name)[0] = v
        for name, v in zip(_feat_names(slot), fv):
            scriptOp.appendChan(name)[0] = v
        vals  += [float(v) for v in pv[:-1]] + [int(valid)]
        fvals += [float(v) for v in fv[:-1]] + [int(valid)]

    S['last'], S['last_f'] = last, last_f

    # ---------- envoi OSC ----------
    osc = P_.Oscdat.eval()
    if osc is None:
        return
    if not hasattr(osc, 'sendOSC'):
        debug('Oscdat doit être un OSC Out DAT, pas', osc.OPType)
        return

    # /hands : 132 valeurs (bouton "Afficher les noms OSC" pour la liste)
    if P_.Oscsend.eval():
        osc.sendOSC(P_.Oscaddress.eval(), vals)

    # /hands/feat : 70 valeurs (35 par main, h1 puis h2)
    if P_.Featsend.eval():
        osc.sendOSC(P_.Feataddress.eval(), fvals)
    return
