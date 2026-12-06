# body_local_feat
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Entrée : le CHOP de pose déjà converti et filtré (sortie du Filter One Euro après pose_image),
#   33 échantillons, canaux x y z visibility (branché en entrée, ou choisi dans "CHOP pose").
# Repère dynamique local : origine = body center (moyenne épaules + hanches),
#   unité = moyenne des deux diagonales du tronc (lissée), miroir de x optionnel.
# Sortie CHOP : 33 échantillons, canaux x y (repère du corps), z (d'origine), visibility, scale, torso_ok.
# OSC : /body (134 valeurs) et /body/feat (30 valeurs : 8 points x,y,vis + 6 angles normalisés).
# Version du 28.10.2026.

import math

# Les 33 points de la pose, dans l'ordre officiel de MediaPipe
POINTS = [
    'nose', 'left_eye_inner', 'left_eye', 'left_eye_outer',
    'right_eye_inner', 'right_eye', 'right_eye_outer',
    'left_ear', 'right_ear', 'mouth_left', 'mouth_right',
    'left_shoulder', 'right_shoulder', 'left_elbow', 'right_elbow',
    'left_wrist', 'right_wrist', 'left_pinky', 'right_pinky',
    'left_index', 'right_index', 'left_thumb', 'right_thumb',
    'left_hip', 'right_hip', 'left_knee', 'right_knee',
    'left_ankle', 'right_ankle', 'left_heel', 'right_heel',
    'left_foot_index', 'right_foot_index',
]

LS, RS, LE, RE, LW, RW = 11, 12, 13, 14, 15, 16   # épaules, coudes, poignets
LH, RH = 23, 24                                    # hanches

ANGLE_NAMES = ['left_elbow_angle', 'right_elbow_angle',
               'left_shoulder_angle', 'right_shoulder_angle',
               'torso_lean', 'shoulder_tilt']

# ---------- paramètres personnalisés ----------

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

    page = scriptOp.appendCustomPage('Body')
    page.appendCHOP('Source', label='CHOP pose (vide = entrée)')
    _float(page, 'Minvis',      'Visibilité min du tronc', 0.5, 0.0, 1.0)
    _float(page, 'Scalesmooth', "Lissage de l'échelle",    0.9, 0.0, 0.99)
    _toggle(page, 'Mirrorx',    'Miroir gauche/droite',    True)

    page = scriptOp.appendCustomPage('OSC')
    p = page.appendDAT('Oscdat', label='DAT OSC Out')[0]
    p.default = 'oscout1'
    p.val = 'oscout1'
    _toggle(page, 'Oscsend',     'Envoyer tout le corps',    True)
    _str(page,    'Oscaddress',  'Adresse corps complet',    '/body')
    _toggle(page, 'Featsend',    'Envoyer la sélection',     True)
    _str(page,    'Feataddress', 'Adresse sélection',        '/body/feat')
    _str(page,    'Featpoints',  'Points sélection (index)', '11 12 13 14 15 16 23 24')
    page.appendPulse('Printnames', label='Afficher les noms OSC')
    return

# ---------- noms des valeurs OSC ----------

def _full_names():
    names = []
    for n in POINTS:
        names += [n + '_x', n + '_y', n + '_z', n + '_vis']
    return names + ['scale', 'torso_ok']

def _feat_indices(par, n):
    # "11 12 13" -> [11, 12, 13], en ignorant les valeurs invalides
    return [int(s) for s in par.eval().split() if s.isdigit() and int(s) < n]

def _feat_names(idx):
    names = []
    for i in idx:
        names += [POINTS[i] + '_x', POINTS[i] + '_y', POINTS[i] + '_vis']
    return names + ANGLE_NAMES

def onPulse(par):
    if par.name == 'Printnames':
        sop = par.owner
        print(sop.par.Oscaddress.eval(), ':', ' '.join(_full_names()))
        print(sop.par.Feataddress.eval(), ':',
              ' '.join(_feat_names(_feat_indices(sop.par.Featpoints, len(POINTS)))))
    return

# ---------- outils géométriques ----------

def _joint_angle(a, b, c):
    # angle en B (degrés, 0 à 180) entre les segments B->A et B->C
    ux, uy = a[0] - b[0], a[1] - b[1]
    vx, vy = c[0] - b[0], c[1] - b[1]
    nu, nv = math.hypot(ux, uy), math.hypot(vx, vy)
    if nu < 1e-9 or nv < 1e-9:
        return 0.0
    d = (ux * vx + uy * vy) / (nu * nv)
    return math.degrees(math.acos(max(-1.0, min(1.0, d))))

def _angles(pts):
    P = lambda i: (pts[i][0], pts[i][1])

    # Pliure des coudes : 180 = bras tendu
    l_elbow = _joint_angle(P(LS), P(LE), P(LW))
    r_elbow = _joint_angle(P(RS), P(RE), P(RW))

    # Élévation des bras : 0 = le long du corps, 180 = levé
    l_shoulder = _joint_angle(P(LH), P(LS), P(LE))
    r_shoulder = _joint_angle(P(RH), P(RS), P(RE))

    # Inclinaison du buste : axe milieu des hanches -> milieu des épaules
    sx_, sy_ = (pts[LS][0] + pts[RS][0]) / 2, (pts[LS][1] + pts[RS][1]) / 2
    hx_, hy_ = (pts[LH][0] + pts[RH][0]) / 2, (pts[LH][1] + pts[RH][1]) / 2
    lean = math.degrees(math.atan2(sx_ - hx_, sy_ - hy_))

    # Inclinaison des épaules : positif = épaule gauche plus haute
    tilt = math.degrees(math.atan2(pts[LS][1] - pts[RS][1],
                                   abs(pts[LS][0] - pts[RS][0])))

    # Normalisation pour la reconnaissance
    return [l_elbow / 180.0, r_elbow / 180.0,
            l_shoulder / 180.0, r_shoulder / 180.0,
            lean / 90.0, tilt / 90.0]

# ---------- calcul ----------

def onCook(scriptOp):
    scriptOp.clear()
    P_ = scriptOp.par
    S = scriptOp.storage

    # Source : le CHOP choisi, sinon le CHOP branché en entrée
    src = P_.Source.eval() or (scriptOp.inputs[0] if scriptOp.inputs else None)
    if src is None or src.numSamples < 33:
        return
    X, Y, Z, V = src['x'], src['y'], src['z'], src['visibility']
    if X is None or Y is None:
        return

    torso = (LS, RS, LH, RH)

    # Centre du corps : moyenne des épaules et des hanches
    cx = sum(X[i] for i in torso) / 4.0
    cy = sum(Y[i] for i in torso) / 4.0

    # Échelle : moyenne des deux diagonales épaule-hanche opposée
    d1 = math.hypot(X[LS] - X[RH], Y[LS] - Y[RH])
    d2 = math.hypot(X[RS] - X[LH], Y[RS] - Y[LH])
    raw_scale = 0.5 * (d1 + d2)

    # Mise à jour lissée de l'échelle, seulement si le tronc est bien visible
    torso_ok = V is None or min(V[i] for i in torso) >= P_.Minvis.eval()
    scale = S.get('scale')
    if torso_ok and raw_scale > 1e-6:
        a = P_.Scalesmooth.eval()
        scale = raw_scale if scale is None else a * scale + (1 - a) * raw_scale
        S['scale'] = scale
    if scale is None:
        return   # pas encore d'échelle fiable

    sx = -1.0 if P_.Mirrorx.eval() else 1.0

    # Sortie CHOP : un échantillon par point
    n = src.numSamples
    scriptOp.numSamples = n
    nx  = scriptOp.appendChan('x')
    ny  = scriptOp.appendChan('y')
    nz  = scriptOp.appendChan('z')
    nv  = scriptOp.appendChan('visibility')
    csc = scriptOp.appendChan('scale')
    cok = scriptOp.appendChan('torso_ok')

    pts = []
    for i in range(n):
        x = sx * (X[i] - cx) / scale          # x, y dans le repère du corps
        y = (Y[i] - cy) / scale
        z = Z[i] if Z is not None else 0.0    # z d'origine, inchangé
        v = V[i] if V is not None else 1.0
        nx[i], ny[i], nz[i], nv[i] = x, y, z, v
        csc[i] = scale
        cok[i] = 1.0 if torso_ok else 0.0
        pts.append((float(x), float(y), float(z), float(v)))

    # ---------- envoi OSC ----------
    osc = P_.Oscdat.eval()
    if osc is None:
        return
    if not hasattr(osc, 'sendOSC'):
        debug('Oscdat doit être un OSC Out DAT, pas', osc.OPType)
        return

    # /body : 134 valeurs, point par point (x y z vis) dans l'ordre MediaPipe, puis scale torso_ok
    # (bouton "Afficher les noms OSC" pour la liste complète)
    if P_.Oscsend.eval():
        vals = []
        for p in pts:
            vals += list(p)
        vals += [float(scale), int(torso_ok)]
        osc.sendOSC(P_.Oscaddress.eval(), vals)

    # /body/feat : 30 valeurs avec la sélection par défaut, dans cet ordre :
    # left_shoulder_x left_shoulder_y left_shoulder_vis right_shoulder_x right_shoulder_y right_shoulder_vis left_elbow_x left_elbow_y left_elbow_vis right_elbow_x right_elbow_y right_elbow_vis left_wrist_x left_wrist_y left_wrist_vis right_wrist_x right_wrist_y right_wrist_vis left_hip_x left_hip_y left_hip_vis right_hip_x right_hip_y right_hip_vis left_elbow_angle right_elbow_angle left_shoulder_angle right_shoulder_angle torso_lean shoulder_tilt
    # (angles de coude et d'épaule divisés par 180, torso_lean et shoulder_tilt divisés par 90)
    # Pour un classifieur : ne pas mettre les _vis dans le dataset.
    if P_.Featsend.eval():
        feat = []
        for i in _feat_indices(P_.Featpoints, n):
            x, y, z, v = pts[i]
            feat += [x, y, v]
        feat += _angles(pts)
        osc.sendOSC(P_.Feataddress.eval(), feat)
    return
