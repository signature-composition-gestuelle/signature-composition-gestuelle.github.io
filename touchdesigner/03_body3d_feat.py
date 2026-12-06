# body3d_feat
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Entrée : le DAT pose_results (worldLandmarks : 3D, en mètres, centrés sur les hanches).
# Repère du tronc : X vers la gauche de la personne, Y vers le haut le long du buste,
#   Z vers l'avant de la personne. Gauche/droite anatomiques (indépendant du miroir).
# Filtre One Euro réglable, séparément pour x/y et pour z.
# Sortie CHOP : 1 échantillon, 24 features + valid + shoulder_width.
# OSC : /body3d/feat (25 valeurs).
# Version du 28.10.2026.

import json, math

NOSE, LS, RS, LE, RE, LW, RW, LH, RH = 0, 11, 12, 13, 14, 15, 16, 23, 24
USED     = (NOSE, LS, RS, LE, RE, LW, RW, LH, RH)
REQUIRED = (LS, RS, LE, RE, LW, RW, LH, RH)   # points dont la visibilité décide de valid

FEAT_NAMES = [
    'l_upperarm_x', 'l_upperarm_y', 'l_upperarm_z',
    'l_forearm_x',  'l_forearm_y',  'l_forearm_z',
    'r_upperarm_x', 'r_upperarm_y', 'r_upperarm_z',
    'r_forearm_x',  'r_forearm_y',  'r_forearm_z',
    'l_wrist_x', 'l_wrist_y', 'l_wrist_z',
    'r_wrist_x', 'r_wrist_y', 'r_wrist_z',
    'wrists_dist', 'l_wrist_head', 'r_wrist_head',
    'lean_side', 'lean_fwd', 'twist',
]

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

    page = scriptOp.appendCustomPage('Body3D')
    p = page.appendDAT('Source', label='DAT pose_results')[0]
    p.default = 'MediaPipe/pose_results'
    p.val = 'MediaPipe/pose_results'
    _float(page,  'Minvis',   'Visibilité min',            0.5, 0.0, 1.0)
    _toggle(page, 'Holdlast', 'Garder la dernière valeur', True)

    page = scriptOp.appendCustomPage('Filtre')
    _toggle(page, 'Filteron',   'Filtre One Euro',         True)
    _toggle(page, 'Filterxy',   'Filtrer x et y',          True)
    _float(page,  'Mincutoff',  'x, y : min cutoff (Hz)',  1.0, 0.1, 5.0)
    _float(page,  'Beta',       'x, y : beta',             1.0, 0.0, 10.0)
    _toggle(page, 'Filterz',    'Filtrer z',               True)
    _float(page,  'Mincutoffz', 'z : min cutoff (Hz)',     0.5, 0.1, 5.0)
    _float(page,  'Betaz',      'z : beta',                0.5, 0.0, 10.0)

    page = scriptOp.appendCustomPage('OSC')
    _toggle(page, 'Oscsend', 'Envoyer en OSC', True)
    p = page.appendDAT('Oscdat', label='DAT OSC Out')[0]
    p.default = 'oscout1'
    p.val = 'oscout1'
    _str(page, 'Oscaddress', 'Adresse OSC', '/body3d/feat')
    page.appendPulse('Printnames', label='Afficher les noms OSC')
    return

def onPulse(par):
    if par.name == 'Printnames':
        print(par.owner.par.Oscaddress.eval(), ':', ' '.join(FEAT_NAMES + ['valid']))
    return

# ---------- vecteurs 3D ----------

def _sub(a, b):   return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _mid(a, b):   return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
def _mul(a, s):   return (a[0] * s, a[1] * s, a[2] * s)
def _dot(a, b):   return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def _len(a):      return math.sqrt(_dot(a, a))
def _cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

def _unit(a):
    n = _len(a)
    return _mul(a, 1.0 / n) if n > 1e-9 else (0.0, 0.0, 0.0)

# ---------- filtre One Euro ----------

def _alpha(cutoff, dt):
    tau = 1.0 / (2.0 * math.pi * cutoff)
    return 1.0 / (1.0 + tau / dt)

def _one_euro(state, key, x, dt, mincut, beta, dcut=1.0):
    s = state.get(key)
    if s is None or dt <= 0:
        state[key] = (x, 0.0)
        return x
    prev, dprev = s
    d = dprev + _alpha(dcut, dt) * ((x - prev) / dt - dprev)
    v = prev + _alpha(mincut + beta * abs(d), dt) * (x - prev)
    state[key] = (v, d)
    return v

# ---------- features ----------

def _features(P):
    msh  = _mid(P[LS], P[RS])
    mhip = _mid(P[LH], P[RH])

    # Repère du tronc : X vers la gauche de la personne, Y vers le haut, Z vers l'avant
    X = _unit(_sub(P[LS], P[RS]))
    up = _sub(msh, mhip)
    Y = _unit(_sub(up, _mul(X, _dot(up, X))))
    Z = _cross(X, Y)
    T = lambda v: [_dot(v, X), _dot(v, Y), _dot(v, Z)]   # vecteur exprimé dans ce repère

    sw = _len(_sub(P[LS], P[RS])) or 1e-6               # échelle : largeur d'épaules

    f = []
    # Directions des segments des bras (vecteurs unitaires)
    f += T(_unit(_sub(P[LE], P[LS]))) + T(_unit(_sub(P[LW], P[LE])))
    f += T(_unit(_sub(P[RE], P[RS]))) + T(_unit(_sub(P[RW], P[RE])))
    # Poignets par rapport au milieu des épaules
    f += [c / sw for c in T(_sub(P[LW], msh))]
    f += [c / sw for c in T(_sub(P[RW], msh))]
    # Distances
    f.append(_len(_sub(P[LW], P[RW])) / sw)
    f.append(_len(_sub(P[LW], P[NOSE])) / sw)
    f.append(_len(_sub(P[RW], P[NOSE])) / sw)
    # Inclinaison : la verticale vue depuis le tronc (y de MediaPipe pointe vers le bas)
    g = T((0.0, -1.0, 0.0))
    f += [-g[0], -g[2]]
    # Torsion : ligne des hanches par rapport à la ligne des épaules
    h = T(_sub(P[LH], P[RH]))
    f.append(math.degrees(math.atan2(h[2], h[0])) / 90.0)
    return f, sw

# ---------- calcul ----------

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    P_ = scriptOp.par
    S = scriptOp.storage

    try:
        w = json.loads(P_.Source.eval().text)['poseResults']['worldLandmarks'][0]
    except Exception:
        w = None

    now = absTime.seconds
    dt = now - S['t'] if S.get('t') is not None else 0.0
    S['t'] = now
    oe = S.get('oe', {}) if dt <= 0.5 else {}   # pause trop longue : filtre réinitialisé

    valid = (w is not None and len(w) >= 33 and
             min(w[i].get('visibility', 1.0) for i in REQUIRED) >= P_.Minvis.eval())

    # Réglages du filtre par axe : (actif, min cutoff, beta)
    on = P_.Filteron.eval()
    axes = [(on and P_.Filterxy.eval(), P_.Mincutoff.eval(),  P_.Beta.eval())] * 2 + \
           [(on and P_.Filterz.eval(),  P_.Mincutoffz.eval(), P_.Betaz.eval())]

    if valid:
        P = {}
        for i in USED:
            raw = (w[i]['x'], w[i]['y'], w[i]['z'])
            P[i] = tuple(
                _one_euro(oe, (i, k), raw[k], dt, mc, b) if active else raw[k]
                for k, (active, mc, b) in enumerate(axes))
        feats, sw = _features(P)
        S['last'] = (feats, sw)
    else:
        oe = {}
        last = S.get('last')
        feats, sw = last if (P_.Holdlast.eval() and last) else ([0.0] * len(FEAT_NAMES), 0.0)
    S['oe'] = oe

    for name, v in zip(FEAT_NAMES, feats):
        scriptOp.appendChan(name)[0] = v
    scriptOp.appendChan('valid')[0] = 1.0 if valid else 0.0
    scriptOp.appendChan('shoulder_width')[0] = sw

    # ---------- envoi OSC ----------
    # /body3d/feat : 25 valeurs, dans cet ordre :
    # l_upperarm_x l_upperarm_y l_upperarm_z l_forearm_x l_forearm_y l_forearm_z r_upperarm_x r_upperarm_y r_upperarm_z r_forearm_x r_forearm_y r_forearm_z l_wrist_x l_wrist_y l_wrist_z r_wrist_x r_wrist_y r_wrist_z wrists_dist l_wrist_head r_wrist_head lean_side lean_fwd twist valid
    if P_.Oscsend.eval():
        osc = P_.Oscdat.eval()
        if osc is not None and hasattr(osc, 'sendOSC'):
            osc.sendOSC(P_.Oscaddress.eval(), [float(v) for v in feats] + [int(valid)])
        elif osc is not None:
            debug('Oscdat doit être un OSC Out DAT, pas', osc.OPType)
    return
