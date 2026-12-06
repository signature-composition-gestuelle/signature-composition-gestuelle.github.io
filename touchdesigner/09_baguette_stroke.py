# baguette_stroke
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Entrées : pose_results (avant-bras) et hand_results (paume, pouce, posture).
# Détection des frappes de poignet (mimées, mains nues ou prise hybride) :
#   signal = inclinaison du pouce (par défaut), vitesse angulaire omega (°/s),
#   descente -> arrêt = frappe, puis type de coup (full, down, tap, up) après Posttime.
#   Posture de jeu (doigts repliés) maintenue Posturehold ms ; rejet des rotations de la main
#   (cohérence paume/pouce, redressement de la paume) ; tolérance aux pertes de suivi ;
#   déclenchement à l'impact ou anticipé (pendant la descente).
# Sortie CHOP : l_* et r_* (hand_pitch, thumb_pitch, omega, hit, hit_vel, pre_amp, post_amp,
#   stroke_type, posture_ok, valid, roll, rot_rej, ...).
# OSC :
#   /stroke       side(0 g, 1 d) vel_norm vel_deg pre_amp grip
#   /stroke/type  side type(0 full, 1 down, 2 tap, 3 up) pre_amp post_amp
#   /percu        18 valeurs continues (bouton "Afficher les noms OSC")
# Réglages conseillés d'après les tests (frappes_test1 à 5, ~21-25 Hz) : valeurs par défaut.
# Latence totale mesurée ~250-400 ms (chaîne vidéo) ; le script ajoute 20-50 ms.
# "Rotation autour de l'avant-bras max" = 180 (ignorée) : pas discriminante (test5).
# Version du 10.11.2026.

import json, math

# Index des points de la pose : (coude, poignet, index, auriculaire, pouce)
POSE_ARM = {'l': (13, 15, 19, 17, 21), 'r': (14, 16, 20, 18, 22)}
UP = (0.0, -1.0, 0.0)            # dans MediaPipe, y pointe vers le bas
FINGER_PIP = [(5, 6, 7), (9, 10, 11), (13, 14, 15), (17, 18, 19)]   # (mcp, pip, dip)

SIDE_CHANS = ['hand_pitch', 'thumb_pitch', 'forearm_pitch', 'wrist_pitch', 'palm_tilt',
              'grip', 'curl', 'thumb_bend', 'thumb_straight', 'thumb_straight_2d',
              'thumb_index', 'posture', 'posture_ok',
              'omega', 'hit', 'hit_vel', 'pre_amp', 'post_amp', 'stroke_type', 'valid',
              'roll', 'rot_rej']
CONT_CHANS = ['hand_pitch', 'thumb_pitch', 'forearm_pitch', 'wrist_pitch', 'palm_tilt',
              'grip', 'posture_ok', 'omega', 'valid']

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

def onSetupParameters(scriptOp):
    scriptOp.destroyCustomPars()

    page = scriptOp.appendCustomPage('Sources')
    _dat(page, 'Posesource', 'DAT pose_results', 'MediaPipe/pose_results')
    _dat(page, 'Handsource', 'DAT hand_results', 'MediaPipe/hand_results')
    _menu(page, 'Palmsource', 'Source de la main', ['hands', 'pose'],
          ['Modèle des mains', 'Points de la pose'], 'hands')
    _float(page,  'Minscore',  'Score min (handedness)', 0.5, 0.0, 1.0)
    _toggle(page, 'Swapsides', 'Inverser gauche/droite (mains)', False)
    _float(page,  'Minvis',    'Visibilité min (coude, poignet)', 0.5, 0.0, 1.0)
    _float(page,  'Losstol',   'Tolérance de perte (ms)', 300.0, 0.0, 1000.0)

    page = scriptOp.appendCustomPage('Filtre')
    _toggle(page, 'Filteron',  'Filtre One Euro', True)
    _float(page,  'Mincutoff', 'Min cutoff (Hz)', 2.0, 0.1, 10.0)
    _float(page,  'Beta',      'Beta', 0.02, 0.0, 0.2)

    page = scriptOp.appendCustomPage('Frappe')
    _menu(page, 'Signal', 'Signal de détection', ['thumb', 'hand', 'wrist'],
          ['Inclinaison du pouce', 'Inclinaison de la paume', 'Cassure du poignet'], 'thumb')
    _menu(page, 'Trigmode', 'Déclenchement', ['impact', 'anticip'],
          ["À l'impact", 'Anticipé (pendant la descente)'], 'impact')
    _float(page, 'Downvel',     'Vitesse de descente (°/s)',      30.0, 5.0, 1000.0)
    _float(page, 'Stopvel',     "Vitesse d'arrêt (°/s)",           15.0, 0.0, 300.0)
    _float(page, 'Stopratio',   'Arrêt relatif (fraction du pic)', 0.25, 0.0, 0.9)
    _float(page, 'Minpeak',     'Vitesse min de frappe (°/s)',    100.0, 10.0, 2000.0)
    _float(page, 'Minamp',      'Amplitude min (°)',               12.0, 0.5, 60.0)
    _float(page, 'Mininterval', 'Intervalle min (ms)',            120.0, 0.0, 400.0)
    _float(page, 'Velmax',      'Vitesse pour intensité 1 (°/s)', 800.0, 50.0, 5000.0)
    _float(page, 'Highamp',     'Amplitude "haut" (°)',            25.0, 2.0, 90.0)
    _float(page, 'Posttime',    'Délai de qualification (ms)',    120.0, 30.0, 400.0)

    page = scriptOp.appendCustomPage('Rotation')
    _toggle(page, 'Rotreject', 'Rejeter les rotations de la main', True)
    _float(page,  'Cohmin',    'Cohérence paume / pouce min',          0.3, 0.0, 1.0)
    _float(page,  'Tiltmax',   'Redressement de la paume max (°)',     20.0, 0.0, 90.0)
    _float(page,  'Rollmax',   "Rotation autour de l'avant-bras max (°, 180 = ignorée)", 180.0, 0.0, 180.0)

    page = scriptOp.appendCustomPage('Posture')
    _toggle(page, 'Posturegate', 'Frappes seulement en posture de jeu', True)
    _float(page,  'Curlmin',     'Pliure min des doigts (°)',              60.0, 0.0, 180.0)
    _float(page,  'Thumbmax',    'Pliure max du pouce (°, 270 = ignorée)', 270.0, 0.0, 270.0)
    _float(page,  'Posturehold', 'Maintien de la posture (ms)',           300.0, 0.0, 1000.0)
    _float(page,  'Gripam',      'Prise américaine à partir de (°)',       30.0, 0.0, 90.0)
    _float(page,  'Gripfr',      'Prise française à partir de (°)',        60.0, 0.0, 90.0)

    page = scriptOp.appendCustomPage('OSC')
    _dat(page, 'Oscdat', 'DAT OSC Out', 'oscout1')
    _toggle(page, 'Oscsend', 'Envoyer en OSC', True)
    _str(page, 'Addrstroke', 'Adresse frappe',   '/stroke')
    _str(page, 'Addrtype',   'Adresse type',     '/stroke/type')
    _str(page, 'Addrcont',   'Adresse continue', '/percu')
    page.appendPulse('Printnames', label='Afficher les noms OSC')
    return

def onPulse(par):
    if par.name == 'Printnames':
        P_ = par.owner.par
        cont = [sd + '_' + n for sd in ('l', 'r') for n in CONT_CHANS]
        print(P_.Addrstroke.eval(), ': side vel_norm vel_deg pre_amp grip')
        print(P_.Addrtype.eval(),   ': side type pre_amp post_amp')
        print(P_.Addrcont.eval(),   ':', ' '.join(cont))
    return

# ---------- vecteurs ----------

def _sub(a, b):   return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _mid(a, b):   return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
def _mul(a, k):   return (a[0] * k, a[1] * k, a[2] * k)
def _dot(a, b):   return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def _len(a):      return math.sqrt(_dot(a, a))
def _cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

def _unit(a):
    n = _len(a)
    return _mul(a, 1.0 / n) if n > 1e-9 else (0.0, 0.0, 0.0)

def _wrap(a):
    return (a + 180.0) % 360.0 - 180.0

def _pitch(v):
    # angle par rapport à l'horizontale, en degrés (positif = vers le haut)
    n = _len(v)
    return math.degrees(math.asin(max(-1.0, min(1.0, _dot(v, UP) / n)))) if n > 1e-9 else 0.0

def _tilt(n):
    # 0 = paume à plat, 90 = paume verticale
    l = _len(n)
    return math.degrees(math.acos(min(1.0, abs(_dot(n, UP)) / l))) if l > 1e-9 else 0.0

def _angle(u, v):
    nu, nv = _len(u), _len(v)
    if nu < 1e-9 or nv < 1e-9:
        return 0.0
    return math.degrees(math.acos(max(-1.0, min(1.0, _dot(u, v) / (nu * nv)))))

def _bend(a, b, c):
    # pliure en b, en degrés : 0 = segments alignés
    return 180.0 - _angle(_sub(a, b), _sub(c, b))

def _straight(p1, p2, p3, p4):
    # rectitude d'une chaîne de 3 segments (2D ou 3D) : 1 = parfaitement droite
    seg = math.dist(p1, p2) + math.dist(p2, p3) + math.dist(p3, p4)
    return math.dist(p1, p4) / seg if seg > 1e-9 else 0.0

def _roll(forearm, normal):
    # Rotation de la paume autour de l'axe de l'avant-bras (degrés)
    a = _unit(forearm)
    n = _sub(normal, _mul(a, _dot(a, normal)))
    ref = _sub(UP, _mul(a, _dot(a, UP)))
    if _len(ref) < 0.2:                     # avant-bras presque vertical : autre référence
        ref = _sub((0.0, 0.0, -1.0), _mul(a, -a[2]))
    if _len(n) < 1e-9 or _len(ref) < 1e-9:
        return 0.0
    return math.degrees(math.atan2(_dot(_cross(ref, n), a), _dot(ref, n)))

# ---------- filtre One Euro ----------

def _alpha(cutoff, dt):
    tau = 1.0 / (2.0 * math.pi * cutoff)
    return 1.0 / (1.0 + tau / dt)

def _one_euro(s, x, dt, mincut, beta, dcut=1.0):
    if s.get('fx') is None:
        s['fx'], s['fd'] = x, 0.0
        return x
    d = s['fd'] + _alpha(dcut, dt) * ((x - s['fx']) / dt - s['fd'])
    v = s['fx'] + _alpha(mincut + beta * abs(d), dt) * (x - s['fx'])
    s['fx'], s['fd'] = v, d
    return v

# ---------- lecture des données ----------

def _load_all(dat):
    try:
        return json.loads(dat.text)
    except Exception:
        return {}

def _hands_by_side(data, P_):
    # Renvoie {côté: (points 3D, points image, ratio)}
    out = {}
    res   = data.get('gestureResults', {})
    world = res.get('worldLandmarks', [])
    img   = res.get('landmarks', [])
    hands = res.get('handedness') or res.get('handednesses') or []
    r     = data.get('resolution', {})
    ratio = r.get('height', 720) / r.get('width', 1280)
    for i, h in enumerate(world):
        if len(h) != 21 or i >= len(hands) or not hands[i]:
            continue
        if i >= len(img) or len(img[i]) != 21:
            continue
        cat = hands[i][0]
        if cat.get('score', 0.0) < P_.Minscore.eval():
            continue
        side = {'left': 'l', 'right': 'r'}.get(cat.get('categoryName', '').lower())
        if side and P_.Swapsides.eval():
            side = {'l': 'r', 'r': 'l'}[side]
        if side and side not in out:
            out[side] = (h, img[i], ratio)
    return out

def _measure(side, pw, hands, P_):
    # Angles et posture d'un côté, ou None si non mesurable
    e, w, ix, pk, th = POSE_ARM[side]
    if pw is None or len(pw) < 33:
        return None
    if min(pw[e].get('visibility', 1), pw[w].get('visibility', 1)) < P_.Minvis.eval():
        return None
    Q = lambda i: (pw[i]['x'], pw[i]['y'], pw[i]['z'])
    forearm = _sub(Q(w), Q(e))
    m = {'forearm_pitch': _pitch(forearm)}

    if P_.Palmsource.eval() == 'hands':
        if side not in hands:
            return None
        h, im, ratio = hands[side]
        H = lambda i: (h[i]['x'], h[i]['y'], h[i]['z'])                 # 3D, en mètres
        I = lambda i: (im[i]['x'], (1.0 - im[i]['y']) * ratio)          # image, axes corrigés
        wr, idx, mid, pnk = H(0), H(5), H(9), H(17)
        m['hand_pitch']  = _pitch(_sub(mid, wr))
        m['thumb_pitch'] = _pitch(_sub(H(4), H(2)))          # base -> bout du pouce
        m['curl'] = sum(_bend(H(a), H(b), H(c)) for a, b, c in FINGER_PIP) / 4.0

        # Mesures candidates du pouce (le pouce n'est pas utilisé pour la posture par défaut)
        m['thumb_bend'] = _bend(H(0), H(1), H(2)) + _bend(H(1), H(2), H(3)) + _bend(H(2), H(3), H(4))
        m['thumb_straight']    = _straight(H(1), H(2), H(3), H(4))
        m['thumb_straight_2d'] = _straight(I(1), I(2), I(3), I(4))
        m['thumb_index'] = _angle(_sub(H(4), H(2)), _sub(H(5), H(0)))

        m['posture'] = int(m['curl'] >= P_.Curlmin.eval() and
                           m['thumb_bend'] <= P_.Thumbmax.eval())
    else:
        wr, idx, pnk = Q(w), Q(ix), Q(pk)
        m['hand_pitch']  = _pitch(_sub(_mid(idx, pnk), wr))
        m['thumb_pitch'] = _pitch(_sub(Q(th), wr))            # approximation grossière
        for n in ('curl', 'thumb_bend', 'thumb_straight', 'thumb_straight_2d', 'thumb_index'):
            m[n] = 0.0
        m['posture'] = 1                                      # non mesurable avec la pose

    normal = _cross(_sub(idx, wr), _sub(pnk, wr))
    m['palm_tilt'] = _tilt(normal)
    m['roll'] = _roll(forearm, normal)
    m['wrist_pitch'] = m['hand_pitch'] - m['forearm_pitch']
    return m

# ---------- détection de frappe ----------

def _snap(m):
    # état de la paume mémorisé au point haut : (inclinaison, orientation, rotation)
    return (m['hand_pitch'], m['palm_tilt'], m['roll'])

def _hit_event(s, theta, P_):
    # critères de la frappe, calculés sur la descente parcourue jusqu'ici
    pre = s['start'] - min(s['imp'], theta)
    hp0, tl0, _ = s['snap0']
    coh = (hp0 - s['hp_min']) / pre if pre > 1e-6 else 0.0   # descente paume / pouce
    raise_tl = s['tl_max'] - tl0                              # redressement de la paume
    return ('hit', s['peak'], pre, coh, raise_tl, s['roll_dev'])

def _step(s, theta_raw, m, now, P_):
    events = []
    hp, tl, rl = _snap(m)
    gap = P_.Losstol.eval() / 1000.0
    dt = now - s['t'] if s.get('t') is not None else 0.0
    if s.get('theta') is None or dt <= 0 or dt > gap:
        # premier point ou perte de suivi trop longue : on repart de zéro
        s.update(theta=theta_raw, t=now, omega=0.0, state='idle', top=theta_raw,
                 top_snap=_snap(m), fx=None)
        return events

    # Après une perte courte, dt couvre tout le trou : la vitesse est la moyenne sur la perte
    theta = _one_euro(s, theta_raw, dt, P_.Mincutoff.eval(), P_.Beta.eval()) \
        if P_.Filteron.eval() else theta_raw
    w = (theta - s['theta']) / dt          # vitesse angulaire (°/s), négative = descente
    state = s['state']
    anticip = P_.Trigmode.eval() == 'anticip'
    interval_ok = now - s.get('last_hit', -1e9) >= P_.Mininterval.eval() / 1000.0

    if state == 'post':
        s['post_max'] = max(s['post_max'], theta)
        if now - s['imp_t'] >= P_.Posttime.eval() / 1000.0 or w < -P_.Downvel.eval():
            pre = s['start'] - s['imp']
            post = s['post_max'] - s['imp']
            hi = P_.Highamp.eval()
            typ = {(True, True): 0, (True, False): 1,
                   (False, False): 2, (False, True): 3}[(pre >= hi, post >= hi)]
            events.append(('type', typ, pre, post))
            s['top'], s['top_snap'] = s['post_max'], _snap(m)
            state = 'idle'

    if state == 'idle':
        if w < -P_.Downvel.eval():
            state = 'down'
            # départ de la descente : le point haut, avec l'état de la paume à ce moment
            if s['top'] >= s['theta']:
                s['start'], s['snap0'] = s['top'], s['top_snap']
            else:
                s['start'], s['snap0'] = s['theta'], s['prev_snap']
            s['peak'], s['imp'] = -w, theta
            s['hp_min'], s['tl_max'] = hp, tl
            s['roll_dev'] = abs(_wrap(rl - s['snap0'][2]))
            s['fired'] = False
        elif w >= 0:
            s['top'], s['top_snap'] = theta, _snap(m)

    if state == 'down':
        s['peak'] = max(s['peak'], -w)
        s['imp'] = min(s['imp'], theta)
        s['hp_min'] = min(s['hp_min'], hp)
        s['tl_max'] = max(s['tl_max'], tl)
        s['roll_dev'] = max(s['roll_dev'], abs(_wrap(rl - s['snap0'][2])))
        enough = (s['peak'] >= P_.Minpeak.eval() and
                  s['start'] - s['imp'] >= P_.Minamp.eval())

        # Mode anticipé : on déclenche dès que vitesse et amplitude minimales sont atteintes
        if anticip and not s['fired'] and enough and interval_ok:
            s['fired'], s['last_hit'] = True, now
            events.append(_hit_event(s, theta, P_))

        # Impact : la vitesse retombe sous une fraction du pic (ou sous le seuil fixe)
        stop = max(P_.Stopvel.eval(), P_.Stopratio.eval() * s['peak'])
        if w > -stop:
            if not s['fired'] and enough and interval_ok:
                s['fired'], s['last_hit'] = True, now
                events.append(_hit_event(s, theta, P_))
            if s['fired']:
                state, s['imp_t'], s['post_max'] = 'post', now, theta
            else:
                state = 'idle'
                s['top'], s['top_snap'] = theta, _snap(m)

    s.update(theta=theta, t=now, omega=w, state=state, prev_snap=_snap(m))
    return events

# ---------- calcul ----------

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    P_ = scriptOp.par
    S = scriptOp.storage
    sides = S.get('sides') or {'l': {}, 'r': {}}

    pose_dat, hand_dat = P_.Posesource.eval(), P_.Handsource.eval()
    driver = hand_dat if P_.Palmsource.eval() == 'hands' else pose_dat
    h = hash(driver.text) if driver is not None else None
    fresh = h is not None and h != S.get('drv')   # nouvelle donnée de la source qui pilote
    S['drv'] = h

    hits, types = [], []
    if fresh:
        pose = _load_all(pose_dat).get('poseResults', {}) if pose_dat is not None else {}
        pw = (pose.get('worldLandmarks') or [None])[0]
        hands = _hands_by_side(_load_all(hand_dat), P_) if hand_dat is not None else {}
        now = absTime.seconds

        for sd in ('l', 'r'):
            s = sides[sd]
            s['hit'] = 0
            s['rot_rej'] = 0
            m = _measure(sd, pw, hands, P_)
            if m is None:
                # Main perdue : on garde l'état, _step décidera au retour selon la durée de la perte
                s['valid'] = 0
                continue
            s.update(m)
            s['valid'] = 1
            tilt = m['palm_tilt']
            s['grip'] = 0 if tilt < P_.Gripam.eval() else (1 if tilt < P_.Gripfr.eval() else 2)

            # Posture stabilisée : reste valide un court instant après la dernière posture correcte
            if m['posture']:
                s['pose_t'] = now
            s['posture_ok'] = int(now - s.get('pose_t', -1e9) <= P_.Posturehold.eval() / 1000.0)
            blocked = P_.Posturegate.eval() and not s['posture_ok']

            # La détection suit toujours le geste ; posture et rotation décident d'accepter la frappe
            sig = P_.Signal.eval()
            theta = m['thumb_pitch'] if sig == 'thumb' else \
                    (m['hand_pitch'] if sig == 'hand' else m['wrist_pitch'])
            for ev in _step(s, theta, m, now, P_):
                if ev[0] == 'hit':
                    _, vel, pre, coh, raise_tl, roll_dev = ev
                    # Rotation : pouce qui bascule sans la paume, paume qui se redresse,
                    # ou paume qui tourne autour de l'avant-bras
                    rotated = P_.Rotreject.eval() and (coh < P_.Cohmin.eval() or
                                                       raise_tl > P_.Tiltmax.eval() or
                                                       roll_dev > P_.Rollmax.eval())
                    if rotated:
                        s['rot_rej'] = 1
                    s['accepted'] = not blocked and not rotated
                    if s['accepted']:
                        s.update(hit=1, hit_vel=vel, pre_amp=pre)
                        hits.append((sd, vel, pre, s['grip']))
                elif s.get('accepted'):
                    s.update(stroke_type=ev[1], post_amp=ev[3])
                    types.append((sd, ev[1], ev[2], ev[3]))
    else:
        for sd in ('l', 'r'):
            sides[sd]['hit'] = 0
            sides[sd]['rot_rej'] = 0
    S['sides'] = sides

    for sd in ('l', 'r'):
        s = sides[sd]
        for n in SIDE_CHANS:
            scriptOp.appendChan(sd + '_' + n)[0] = s.get(n, 0.0)

    # ---------- envoi OSC ----------
    if not (fresh and P_.Oscsend.eval()):
        return
    osc = P_.Oscdat.eval()
    if osc is None or not hasattr(osc, 'sendOSC'):
        if osc is not None:
            debug('Oscdat doit être un OSC Out DAT, pas', osc.OPType)
        return
    vmax = P_.Velmax.eval()

    # /stroke : side (0 = gauche, 1 = droite) vel_norm vel_deg pre_amp grip
    for sd, vel, pre, grip in hits:
        osc.sendOSC(P_.Addrstroke.eval(),
                    [int(sd == 'r'), min(vel / vmax, 1.0), float(vel), float(pre), int(grip)])

    # /stroke/type : side type (0 full, 1 down, 2 tap, 3 up) pre_amp post_amp
    for sd, typ, pre, post in types:
        osc.sendOSC(P_.Addrtype.eval(), [int(sd == 'r'), int(typ), float(pre), float(post)])

    # /percu : l_hand_pitch l_thumb_pitch l_forearm_pitch l_wrist_pitch l_palm_tilt l_grip l_posture_ok l_omega l_valid r_hand_pitch r_thumb_pitch r_forearm_pitch r_wrist_pitch r_palm_tilt r_grip r_posture_ok r_omega r_valid
    cont = []
    for sd in ('l', 'r'):
        s = sides[sd]
        for n in CONT_CHANS:
            v = s.get(n, 0.0)
            cont.append(int(v) if n in ('grip', 'posture_ok', 'valid') else float(v))
    osc.sendOSC(P_.Addrcont.eval(), cont)
    return
