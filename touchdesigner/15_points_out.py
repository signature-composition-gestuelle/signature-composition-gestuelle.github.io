# points_out
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Entrées : DAT pose_results et hand_results de MediaPipe (paramètres « Sources »).
# Envoie tous les points du squelette (33) et des deux mains (21 + 21), dans un format unique :
#   x y z à la suite, point par point, longueur toujours fixe (valid = 0 et des zéros si absent),
#   à chaque nouvelle donnée de MediaPipe (pas de doublons).
# Repère (page Repère) :
#   Image corrigée (défaut) : x de 0 à 1, y vers le haut de 0 à 0,5625 (même unité), z relatif de MediaPipe
#     (positif vers la caméra ; pour les mains, relatif au poignet) ;
#   Corps : origine = centre du tronc (épaules et hanches), unité = taille du tronc ; z divisé par la même unité ;
#   Monde 3D (m) : pose en mètres centrée sur les hanches (y vers le haut, z vers la caméra) ; chaque main est
#     placée au poignet de la pose le plus proche (sans pose : main centrée sur son poignet).
#   Miroir de x en option (dans les trois repères).
# OSC (préfixe « /points ») :
#   Format séparé (défaut) :
#     /points/pose    valid x0 y0 z0 … x32 y32 z32 [vis0 … vis32]     1 + 99 (+ 33)
#     /points/hand/l  valid x0 y0 z0 … x20 y20 z20 [score]            1 + 63 (+ 1)
#     /points/hand/r  idem, main droite
#   Format unique : /points/all = pose, puis main gauche, puis main droite, à la suite (228, ou 263 avec
#     visibilité et scores).
#   Ordre des points : celui de MediaPipe (bouton « Afficher les formats OSC »).
# Sortie CHOP : pvalid lvalid rvalid, puis p<i>x p<i>y p<i>z, l<i>x …, r<i>x … (1 échantillon).
# Lissage One Euro en option (désactivé par défaut), par coordonnée, selon le temps réel entre deux données.
# Garder le script actif : un CHOP Execute (Value Change) qui le surveille.
# Version du 03.12.2026 12:50
# Historique :
#   03.12.2026 12:10  première version
#   03.12.2026 12:50  Setup Parameters garde les réglages

import json, math

POSE_NAMES = ['nose', 'left_eye_inner', 'left_eye', 'left_eye_outer', 'right_eye_inner', 'right_eye',
              'right_eye_outer', 'left_ear', 'right_ear', 'mouth_left', 'mouth_right', 'left_shoulder',
              'right_shoulder', 'left_elbow', 'right_elbow', 'left_wrist', 'right_wrist', 'left_pinky',
              'right_pinky', 'left_index', 'right_index', 'left_thumb', 'right_thumb', 'left_hip', 'right_hip',
              'left_knee', 'right_knee', 'left_ankle', 'right_ankle', 'left_heel', 'right_heel',
              'left_foot_index', 'right_foot_index']
HAND_NAMES = ['wrist', 'thumb_cmc', 'thumb_mcp', 'thumb_ip', 'thumb_tip', 'index_mcp', 'index_pip',
              'index_dip', 'index_tip', 'middle_mcp', 'middle_pip', 'middle_dip', 'middle_tip', 'ring_mcp',
              'ring_pip', 'ring_dip', 'ring_tip', 'pinky_mcp', 'pinky_pip', 'pinky_dip', 'pinky_tip']
NP, NH = 33, 21
LS, RS, LH, RH = 11, 12, 23, 24
POSE_WRISTS = (15, 16)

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

def _menu(page, name, label, names, labels, default):
    p = page.appendMenu(name, label=label)[0]
    p.menuNames = names
    p.menuLabels = labels
    p.default = default
    p.val = default

def _dat(page, name, label, default):
    p = page.appendDAT(name, label=label)[0]
    p.default = default
    p.val = default

def _keep_values(scriptOp):
    # valeurs actuelles des paramètres (pour que Setup Parameters ne remette pas tout aux défauts)
    vals = {}
    for p in scriptOp.customPars:
        if p.isPulse or p.isMomentary:
            continue
        try:
            vals[p.name] = (p.style, p.eval() if p.style not in ('DAT', 'CHOP', 'TOP', 'COMP', 'OP') else p.val)
        except Exception:
            pass
    return vals

def _restore_values(scriptOp, vals):
    # remet les valeurs gardées sur les paramètres de même nom et de même type ; les nouveaux gardent leur défaut
    n = 0
    for p in scriptOp.customPars:
        k = vals.get(p.name)
        if k is None or k[0] != p.style:
            continue
        ro = p.readOnly
        try:
            p.readOnly = False
            if p.style == 'Menu' and k[1] not in p.menuNames:
                continue
            p.val = k[1]
            n += 1
        except Exception:
            pass
        finally:
            p.readOnly = ro
    return n

def onSetupParameters(scriptOp):
    kept = _keep_values(scriptOp)
    scriptOp.destroyCustomPars()

    page = scriptOp.appendCustomPage('Sources')
    _dat(page, 'Posesource', 'DAT pose_results', 'MediaPipe/pose_results')
    _dat(page, 'Handsource', 'DAT hand_results', 'MediaPipe/hand_results')
    _float(page,  'Minscore',  'Score min (handedness)', 0.5, 0.0, 1.0)
    _toggle(page, 'Swapsides', 'Inverser gauche/droite (mains)', False)

    page = scriptOp.appendCustomPage('Repère')
    _menu(page, 'Space', 'Repère', ['image', 'body', 'world'],
          ['Image corrigée', 'Corps (centre et taille du tronc)', 'Monde 3D (m)'], 'image')
    _toggle(page, 'Mirrorx', 'Miroir de x', False)

    page = scriptOp.appendCustomPage('Lissage')
    _toggle(page, 'Smooth',    'Lissage One Euro', False)
    _float(page,  'Mincutoff', 'Fréquence de coupure min (Hz)', 1.0, 0.01, 10.0)
    _float(page,  'Beta',      'Beta (réactivité aux gestes rapides)', 0.3, 0.0, 5.0)
    _float(page,  'Dcutoff',   'Coupure de la dérivée (Hz)', 1.0, 0.01, 10.0)

    page = scriptOp.appendCustomPage('OSC')
    _dat(page, 'Oscdat', 'DAT OSC Out', 'oscout2')
    _toggle(page, 'Oscsend', 'Envoyer en OSC', True)
    _menu(page, 'Format', 'Format', ['split', 'all'],
          ['Séparé : /pose, /hand/l, /hand/r', 'Unique : /all'], 'split')
    _toggle(page, 'Sendvis', 'Visibilité (pose) et score (mains) à la fin', True)
    _str(page, 'Addr', 'Préfixe OSC', '/points')
    page.appendPulse('Printnames', label='Afficher les formats OSC')
    n = _restore_values(scriptOp, kept)
    if kept:
        print('%s : Setup Parameters, %d réglages gardés' % (scriptOp.name, n))
    return

def onPulse(par):
    if par.name != 'Printnames':
        return
    P_ = par.owner.par
    a, vis = P_.Addr.eval(), P_.Sendvis.eval()
    print('points_out : repère', P_.Space.eval(), '; x y z à la suite, point par point')
    print('%s/pose valid, puis 33 points x y z%s :' % (a, ', puis 33 visibilités' if vis else ''))
    print('   ' + ' '.join('%d:%s' % (i, n) for i, n in enumerate(POSE_NAMES)))
    print('%s/hand/l et %s/hand/r valid, puis 21 points x y z%s :' % (a, a, ', puis le score' if vis else ''))
    print('   ' + ' '.join('%d:%s' % (i, n) for i, n in enumerate(HAND_NAMES)))
    print('Indice de x du point i : 1 + 3 i (y : 2 + 3 i, z : 3 + 3 i) ; visibilité du point i : 100 + i')
    n = 1 + 3 * NP + (NP if vis else 0) + 2 * (1 + 3 * NH + (1 if vis else 0))
    print('%s/all : pose, main gauche, main droite à la suite (%d valeurs)' % (a, n))
    return

# ---------- lecture ----------

def _load(dat):
    try:
        return json.loads(dat.text)
    except Exception:
        return {}

def _hands(data, P_):
    # {côté: (image, monde, score)}, côté 'l' ou 'r' d'après handedness
    res = data.get('gestureResults', {})
    world, img = res.get('worldLandmarks', []), res.get('landmarks', [])
    cats = res.get('handedness') or res.get('handednesses') or []
    out = {}
    for i, w in enumerate(world):
        if len(w) != NH or i >= len(img) or len(img[i]) != NH or i >= len(cats) or not cats[i]:
            continue
        c = cats[i][0]
        sc = c.get('score', 0.0)
        if sc < P_.Minscore.eval():
            continue
        sd = {'left': 'l', 'right': 'r'}.get(c.get('categoryName', '').lower())
        if sd and P_.Swapsides.eval():
            sd = {'l': 'r', 'r': 'l'}[sd]
        if sd and sd not in out:
            out[sd] = (img[i], w, sc)
    return out

# ---------- repères ----------

def _img(p, ratio):
    return (p['x'], (1.0 - p['y']) * ratio, -p.get('z', 0.0))

def _world(p):
    return (p['x'], -p['y'], -p.get('z', 0.0))

def _body_frame(pimg):
    # centre et taille du tronc en coordonnées image corrigées, ou None
    if pimg is None or min(pimg[i][3] for i in (LS, RS, LH, RH)) < 0.5:
        return None
    cx = sum(pimg[i][0] for i in (LS, RS, LH, RH)) / 4.0
    cy = sum(pimg[i][1] for i in (LS, RS, LH, RH)) / 4.0
    d = lambda a, b: math.hypot(pimg[a][0] - pimg[b][0], pimg[a][1] - pimg[b][1])
    sc = 0.5 * (d(LS, RH) + d(RS, LH))
    return (cx, cy, sc) if sc > 1e-6 else None

# ---------- lissage One Euro ----------

def _alpha(cutoff, dt):
    tau = 1.0 / (2.0 * math.pi * cutoff)
    return 1.0 / (1.0 + tau / dt)

def _euro(state, key, vals, dt, P_):
    # vals : liste de nombres ; état par clé : (valeurs filtrées, dérivées filtrées)
    prev = state.get(key)
    if prev is None or dt <= 0 or len(prev[0]) != len(vals):
        state[key] = (list(vals), [0.0] * len(vals))
        return list(vals)
    xs, dxs = prev
    mc, beta, dc = P_.Mincutoff.eval(), P_.Beta.eval(), P_.Dcutoff.eval()
    ad = _alpha(dc, dt)
    out, nd = [], []
    for x, xp, dxp in zip(vals, xs, dxs):
        dx = ad * ((x - xp) / dt) + (1 - ad) * dxp
        a = _alpha(mc + beta * abs(dx), dt)
        out.append(a * x + (1 - a) * xp)
        nd.append(dx)
    state[key] = (out, nd)
    return out

# ---------- calcul ----------

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    P_ = scriptOp.par
    S = scriptOp.storage
    pose_dat, hand_dat = P_.Posesource.eval(), P_.Handsource.eval()
    h = hash(((pose_dat.text if pose_dat is not None else ''), (hand_dat.text if hand_dat is not None else '')))
    fresh = h != S.get('drv')
    S['drv'] = h

    if fresh:
        now = absTime.seconds
        dt = now - S.get('t', now)
        S['t'] = now
        space, mirror = P_.Space.eval(), P_.Mirrorx.eval()
        pdata = _load(pose_dat) if pose_dat is not None else {}
        hdata = _load(hand_dat) if hand_dat is not None else {}
        r = hdata.get('resolution') or pdata.get('resolution') or {}
        ratio = r.get('height', 720) / r.get('width', 1280)
        pr = pdata.get('poseResults', {})
        plm = (pr.get('landmarks') or [None])[0]
        pwl = (pr.get('worldLandmarks') or [None])[0]
        pimg = [_img(p, ratio) + (p.get('visibility', 0.0),) for p in plm] if plm and len(plm) >= NP else None
        pw = [_world(p) for p in pwl] if pwl and len(pwl) >= NP else None
        hands = _hands(hdata, P_)
        frame = _body_frame(pimg)
        if frame:
            S['frame'] = frame
        frame = frame or S.get('frame')
        euro = S.setdefault('euro', {})

        def place(x, y, z):
            if space == 'body' and frame:
                cx, cy, sc = frame
                x, y, z = (x - cx) / sc, (y - cy) / sc, z / sc
            if mirror:
                x = (1.0 - x) if space == 'image' else -x
            return [x, y, z]

        # pose
        pose, vis, pvalid = [0.0] * (3 * NP), [0.0] * NP, 0
        if pimg and (space != 'world' or pw) and (space != 'body' or frame):
            pvalid = 1
            vis = [p[3] for p in pimg[:NP]]
            src = pw if space == 'world' else [p[:3] for p in pimg]
            pose = [v for p in src[:NP] for v in place(*p)]
            if P_.Smooth.eval():
                pose = _euro(euro, 'pose', pose, dt, P_)
        else:
            euro.pop('pose', None)

        # mains
        hout = {}
        for sd in ('l', 'r'):
            vals, valid, score = [0.0] * (3 * NH), 0, 0.0
            if sd in hands and (space != 'body' or frame):
                im, wl, score = hands[sd]
                valid = 1
                if space == 'world':
                    # main placée au poignet de la pose le plus proche (en image), sinon sur son poignet
                    w0 = _world(wl[0])
                    anchor = (0.0, 0.0, 0.0)
                    if pimg and pw:
                        hx, hy = im[0]['x'], (1.0 - im[0]['y']) * ratio
                        d, i = min((math.hypot(pimg[i][0] - hx, pimg[i][1] - hy), i) for i in POSE_WRISTS)
                        anchor = pw[i]
                    pts = [tuple(a - b + c for a, b, c in zip(_world(p), w0, anchor)) for p in wl]
                else:
                    pts = [_img(p, ratio) for p in im]
                vals = [v for p in pts for v in place(*p)]
                if P_.Smooth.eval():
                    vals = _euro(euro, sd, vals, dt, P_)
            else:
                euro.pop(sd, None)
            hout[sd] = (valid, vals, score)

        S['out'] = {'pose': (pvalid, pose, vis), 'hands': hout}

        # OSC
        if P_.Oscsend.eval():
            osc = P_.Oscdat.eval()
            if osc is not None and hasattr(osc, 'sendOSC'):
                a, withvis = P_.Addr.eval(), P_.Sendvis.eval()
                mp = [float(pvalid)] + pose + (vis if withvis else [])
                ml = {sd: [float(hout[sd][0])] + hout[sd][1] + ([float(hout[sd][2])] if withvis else [])
                      for sd in ('l', 'r')}
                if P_.Format.eval() == 'all':
                    osc.sendOSC(a + '/all', mp + ml['l'] + ml['r'])
                else:
                    osc.sendOSC(a + '/pose', mp)
                    osc.sendOSC(a + '/hand/l', ml['l'])
                    osc.sendOSC(a + '/hand/r', ml['r'])
            elif osc is not None:
                debug('Oscdat doit être un OSC Out DAT, pas', osc.OPType)

    # sortie CHOP
    out = S.get('out')
    if not out:
        return
    pvalid, pose, vis = out['pose']
    scriptOp.appendChan('pvalid')[0] = pvalid
    for sd in ('l', 'r'):
        scriptOp.appendChan(sd + 'valid')[0] = out['hands'][sd][0]
    for i in range(NP):
        for k, ax in enumerate('xyz'):
            scriptOp.appendChan('p%d%s' % (i, ax))[0] = pose[3 * i + k]
    for sd in ('l', 'r'):
        vals = out['hands'][sd][1]
        for i in range(NH):
            for k, ax in enumerate('xyz'):
                scriptOp.appendChan('%s%d%s' % (sd, i, ax))[0] = vals[3 * i + k]
    return
