import json, math

# Capteurs virtuels type R-IoT (format BITalino, 22 valeurs) a partir de MediaPipe.
# 4 capteurs : paume et bout de l'index, main gauche et main droite.
# Position : poignet de la pose (worldLandmarks, en metres) + forme de la main (worldLandmarks).
# Repere de la piece : x vers la droite de l'image, y vers le haut, z vers la camera.

SENSORS = [('l', 'palm'), ('l', 'index'), ('r', 'palm'), ('r', 'index')]
POSE_WRIST = {'l': 15, 'r': 16}
POSE_HAND = {'l': (15, 17, 19), 'r': (16, 18, 20)}     # poignet, auriculaire, index (pose)
PALM = (0, 5, 9, 13, 17)
FINGERS = [(5, 6, 7, 8), (9, 10, 11, 12), (13, 14, 15, 16), (17, 18, 19, 20)]
G = 9.81

CHANS = ['px', 'py', 'pz', 'vx', 'vy', 'vz', 'ax', 'ay', 'az',
         'gx', 'gy', 'gz', 'speed', 'acc', 'rot', 'rot_env', 'rot_idx',
         'open', 'closed', 'hit', 'hit_vel', 'valid']

# ---------- parametres ----------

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
    _float(page,  'Minscore',  'Score min (handedness)', 0.5, 0.0, 1.0)
    _toggle(page, 'Swapsides', 'Inverser gauche/droite (mains)', False)
    _float(page,  'Minvis',    'Visibilité min du poignet', 0.5, 0.0, 1.0)
    _float(page,  'Losstol',   'Tolérance de perte (ms)', 300.0, 0.0, 2000.0)

    page = scriptOp.appendCustomPage('Mouvement')
    _float(page, 'Fitwindow', 'Fenêtre de calcul (ms)',        150.0, 80.0, 600.0)
    _float(page, 'Veldead',   'Bruit de vitesse au repos (m/s)', 0.05, 0.0, 0.5)
    _float(page, 'Accdead',   'Bruit d\'accélération au repos (m/s²)', 0.5, 0.0, 10.0)

    page = scriptOp.appendCustomPage('Rotation')
    _float(page, 'Gyrosmooth', 'Lissage du gyroscope (0 = aucun)', 0.4, 0.0, 0.95)
    _float(page, 'Gyrodead',   'Bruit de rotation au repos (°/s)', 25.0, 0.0, 200.0)
    _float(page, 'Fastvel',    'Geste rapide au-delà de (m/s)',     1.5, 0.2, 5.0)
    _float(page, 'Fastgain',   'Rotation gardée en geste rapide (0-1)', 0.3, 0.0, 1.0)
    _float(page, 'Rotmax',     'Rotation pour enveloppe = 1 (°/s)', 400.0, 50.0, 2000.0)
    _float(page, 'Envattack',  'Enveloppe : montée (ms)',            30.0, 0.0, 1000.0)
    _float(page, 'Envrelease', 'Enveloppe : descente (ms)',         300.0, 0.0, 3000.0)
    _float(page, 'Radius',     'Rayon de la main pour l\'indice (m)', 0.08, 0.02, 0.3)

    page = scriptOp.appendCustomPage('Main')
    _float(page, 'Closet',  'Fermée sous (ouverture)',  0.35, 0.0, 1.0)
    _float(page, 'Opent',   'Ouverte au-dessus de',     0.55, 0.0, 1.0)
    _float(page, 'Fistdeg', 'Flexion du poing (°)',    220.0, 100.0, 300.0)

    page = scriptOp.appendCustomPage('Déclenchement')
    _menu(page, 'Triggate', 'Actif quand la main est', ['closed', 'open', 'always'],
          ['Fermée', 'Ouverte', 'Toujours'], 'open')
    _menu(page, 'Trigsensor', 'Capteur', ['palm', 'index'], ['Paume', 'Index'], 'palm')
    _float(page, 'Trigvel',  'Vitesse min du geste (m/s)',     0.8, 0.1, 5.0)
    _float(page, 'Trigstop', 'Arrêt sous (fraction du pic)',  0.3, 0.05, 0.9)
    _float(page, 'Triggap',  'Intervalle min (ms)',          150.0, 0.0, 1000.0)

    page = scriptOp.appendCustomPage('OSC')
    _dat(page, 'Oscdat', 'DAT OSC Out', 'oscout1')
    _toggle(page, 'Sendriot',   'Envoyer au format R-IoT', True)
    _str(page,    'Ids',        'ID R-IoT (l_paume l_index r_paume r_index)', '11 12 21 22')
    _toggle(page, 'Senddirect', 'Envoyer les valeurs directes', True)
    _str(page,    'Prefix',     'Préfixe des valeurs directes', '/vimu')
    page.appendPulse('Printnames', label='Afficher les formats OSC')
    return

def onPulse(par):
    if par.name == 'Printnames':
        P_ = par.owner.par
        print('R-IoT /<ID>/raw (22) : acc_x acc_y acc_z (g) gyro_x gyro_y gyro_z (°/s / 1000) '
              'mag_x mag_y mag_z temp bouton1(main fermée) bouton2(frappe) '
              'analog1(enveloppe de rotation) analog2(indice de rotation) '
              'quat_w quat_x quat_y quat_z yaw pitch roll heading')
        print(P_.Prefix.eval() + '/<capteur> (l_palm, l_index, r_palm, r_index) :',
              ' '.join(CHANS))
        print(P_.Prefix.eval() + '/hit : capteur vitesse_pic(m/s)')
    return

# ---------- vecteurs et matrices ----------

def _sub(a, b):   return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _add(a, b):   return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def _mul(a, k):   return (a[0] * k, a[1] * k, a[2] * k)
def _dot(a, b):   return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def _len(a):      return math.sqrt(_dot(a, a))
def _cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

def _unit(a):
    n = _len(a)
    return _mul(a, 1.0 / n) if n > 1e-9 else (0.0, 0.0, 0.0)

def _mean(pts):
    n = float(len(pts))
    return (sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n, sum(p[2] for p in pts) / n)

def _w(p):
    # MediaPipe (y vers le bas, z vers l'avant) -> repere de la piece (y haut, z vers la camera)
    return (p['x'], -p['y'], -p['z'])

def _frame(forward, across):
    # repere du capteur : colonnes x (vers l'index), y (vers les doigts), z (normale de la paume)
    y = _unit(forward)
    z = _unit(_cross(across, y))
    x = _cross(y, z)
    return (x, y, z)

def _to_sensor(R, v):
    return (_dot(R[0], v), _dot(R[1], v), _dot(R[2], v))

def _rel_rotation(R0, R1):
    # rotation de R0 vers R1, exprimee dans le repere du capteur : vecteur axe * angle (rad)
    M = [[_dot(R0[i], R1[j]) for j in range(3)] for i in range(3)]
    tr = M[0][0] + M[1][1] + M[2][2]
    ang = math.acos(max(-1.0, min(1.0, (tr - 1.0) / 2.0)))
    if ang < 1e-6:
        return (0.0, 0.0, 0.0)
    s = 2.0 * math.sin(ang)
    if abs(s) < 1e-6:
        return (0.0, 0.0, 0.0)
    ax = ((M[2][1] - M[1][2]) / s, (M[0][2] - M[2][0]) / s, (M[1][0] - M[0][1]) / s)
    return _mul(_unit(ax), ang)

def _quat(R):
    # quaternion (w x y z) de l'orientation du capteur dans la piece
    m00, m01, m02 = R[0][0], R[1][0], R[2][0]
    m10, m11, m12 = R[0][1], R[1][1], R[2][1]
    m20, m21, m22 = R[0][2], R[1][2], R[2][2]
    tr = m00 + m11 + m22
    if tr > 0:
        s = math.sqrt(tr + 1.0) * 2
        return (0.25 * s, (m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s)
    if m00 > m11 and m00 > m22:
        s = math.sqrt(1.0 + m00 - m11 - m22) * 2
        return ((m21 - m12) / s, 0.25 * s, (m01 + m10) / s, (m02 + m20) / s)
    if m11 > m22:
        s = math.sqrt(1.0 + m11 - m00 - m22) * 2
        return ((m02 - m20) / s, (m01 + m10) / s, 0.25 * s, (m12 + m21) / s)
    s = math.sqrt(1.0 + m22 - m00 - m11) * 2
    return ((m10 - m01) / s, (m02 + m20) / s, (m12 + m21) / s, 0.25 * s)

def _angles(R):
    # angles approximatifs (degres) : lacet autour de la verticale, tangage, roulis
    x, y, z = R
    yaw = math.degrees(math.atan2(y[0], -y[2]))
    pitch = math.degrees(math.asin(max(-1.0, min(1.0, y[1]))))
    roll = math.degrees(math.atan2(x[1], z[1]))
    return yaw, pitch, roll

# ---------- ajustement d'une parabole : vitesse et acceleration ----------

def _fit(samples, now):
    # samples : [(t, (x, y, z))] ; moindres carres p(t) = a + b u + c u^2, u = t - now
    n = len(samples)
    if n < 2:
        return (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
    us = [t - now for t, _ in samples]
    if n == 2:
        du = us[1] - us[0]
        if du <= 0:
            return (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
        v = _mul(_sub(samples[1][1], samples[0][1]), 1.0 / du)
        return v, (0.0, 0.0, 0.0)
    S = [sum(u ** k for u in us) for k in range(5)]
    A = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]]
    det = (A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1])
           - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
           + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]))
    if abs(det) < 1e-18:
        return (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
    vel, acc = [], []
    for k in range(3):
        Y = [sum(p[k] * u ** j for u, (_, p) in zip(us, samples)) for j in range(3)]
        def solve(col):
            B = [row[:] for row in A]
            for i in range(3):
                B[i][col] = Y[i]
            return (B[0][0] * (B[1][1] * B[2][2] - B[1][2] * B[2][1])
                    - B[0][1] * (B[1][0] * B[2][2] - B[1][2] * B[2][0])
                    + B[0][2] * (B[1][0] * B[2][1] - B[1][1] * B[2][0])) / det
        vel.append(solve(1))
        acc.append(2.0 * solve(2))
    return tuple(vel), tuple(acc)

# ---------- main ouverte / fermee ----------

def _angle(u, v):
    nu, nv = _len(u), _len(v)
    if nu < 1e-9 or nv < 1e-9:
        return 0.0
    return math.degrees(math.acos(max(-1.0, min(1.0, _dot(u, v) / (nu * nv)))))

def _openness(H, fist):
    total = 0.0
    for mcp, pip, dip, tip in FINGERS:
        total += _angle(_sub(H[mcp], H[0]),   _sub(H[pip], H[mcp]))
        total += _angle(_sub(H[pip], H[mcp]), _sub(H[dip], H[pip]))
        total += _angle(_sub(H[dip], H[pip]), _sub(H[tip], H[dip]))
    return 1.0 - max(0.0, min(1.0, total / len(FINGERS) / fist))

# ---------- lecture ----------

def _load(dat):
    try:
        return json.loads(dat.text)
    except Exception:
        return {}

def _hands(data, P_):
    res = data.get('gestureResults', {})
    world = res.get('worldLandmarks', [])
    cats = res.get('handedness') or res.get('handednesses') or []
    out = {}
    for i, w in enumerate(world):
        if len(w) != 21 or i >= len(cats) or not cats[i]:
            continue
        c = cats[i][0]
        if c.get('score', 0.0) < P_.Minscore.eval():
            continue
        sd = {'left': 'l', 'right': 'r'}.get(c.get('categoryName', '').lower())
        if sd and P_.Swapsides.eval():
            sd = {'l': 'r', 'r': 'l'}[sd]
        if sd and sd not in out:
            out[sd] = [_w(p) for p in w]
    return out

def _measure(sd, pose, hands, P_):
    # renvoie {capteur: (position, repere)} et l'ouverture de la main, ou None
    if pose is None or len(pose) < 33 or sd not in hands:
        return None
    wi = POSE_WRIST[sd]
    if pose[wi].get('visibility', 1.0) < P_.Minvis.eval():
        return None
    wrist = _w(pose[wi])
    H = hands[sd]
    across = _sub(H[5], H[17])                     # de l'auriculaire vers l'index
    palm_off = _sub(_mean([H[i] for i in PALM]), H[0])
    idx_off = _sub(H[8], H[0])
    return ({'palm':  (_add(wrist, palm_off), _frame(_sub(H[9], H[0]), across)),
             'index': (_add(wrist, idx_off),  _frame(_sub(H[8], H[5]), across))},
            _openness(H, P_.Fistdeg.eval()))

# ---------- calcul ----------

def _smooth(prev, x, a):
    return tuple(a * p + (1 - a) * v for p, v in zip(prev, x))

def _env_step(env, target, dt, attack, release):
    tau = (attack if target > env else release) / 1000.0
    k = 1.0 if tau <= 0 else 1.0 - math.exp(-dt / tau)
    return env + (target - env) * k

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    P_ = scriptOp.par
    S = scriptOp.storage
    st = S.get('st') or {}

    hand_dat = P_.Handsource.eval()
    h = hash(hand_dat.text) if hand_dat is not None else None
    fresh = h is not None and h != S.get('drv')     # nouvelle donnee des mains
    S['drv'] = h

    msgs = []
    if fresh:
        now = absTime.seconds
        pose = (_load(P_.Posesource.eval()).get('poseResults', {}).get('worldLandmarks') or [None])[0] \
            if P_.Posesource.eval() is not None else None
        hands = _hands(_load(hand_dat), P_)
        ids = P_.Ids.eval().split()

        for sd in ('l', 'r'):
            meas = _measure(sd, pose, hands, P_)
            hs = st.setdefault(sd, {'closed': 0})
            if meas is not None:
                sens, o = meas
                hs['open'] = o
                if o < P_.Closet.eval():
                    hs['closed'] = 1
                elif o > P_.Opent.eval():
                    hs['closed'] = 0

            for kind in ('palm', 'index'):
                key = sd + '_' + kind
                s = st.setdefault(key, {})
                s['hit'] = 0
                if meas is None:
                    s['valid'] = 0
                    if now - s.get('seen', -1e9) > P_.Losstol.eval() / 1000.0:
                        s['buf'], s['R'] = [], None          # perte trop longue : on repart
                    continue
                pos, R = meas[0][kind]
                dt = now - s['seen'] if s.get('seen') is not None else 0.0
                s['seen'], s['valid'] = now, 1

                # vitesse et acceleration : parabole sur la fenetre de calcul
                buf = s.get('buf', []) + [(now, pos)]
                win = P_.Fitwindow.eval() / 1000.0
                buf = [b for b in buf if now - b[0] <= win] or [(now, pos)]
                s['buf'] = buf
                vel, acc = _fit(buf, now)
                speed, accn = _len(vel), _len(acc)
                if speed < P_.Veldead.eval():
                    vel, speed = (0.0, 0.0, 0.0), 0.0
                if accn < P_.Accdead.eval():
                    acc, accn = (0.0, 0.0, 0.0), 0.0

                # gyroscope : rotation du repere depuis la mesure precedente (repere du capteur)
                gyro = (0.0, 0.0, 0.0)
                if s.get('R') is not None and 0 < dt <= P_.Losstol.eval() / 1000.0:
                    gyro = _mul(_rel_rotation(s['R'], R), math.degrees(1.0) / dt)
                    if speed > P_.Fastvel.eval():            # geste rapide : rotation peu fiable
                        gyro = _mul(gyro, P_.Fastgain.eval())
                    gyro = _smooth(s.get('gyro', gyro), gyro, P_.Gyrosmooth.eval())
                s['R'] = R
                s['gyro'] = gyro
                rot = _len(gyro)
                rot_eff = max(0.0, rot - P_.Gyrodead.eval())

                # enveloppe de rotation et indice rotation / translation
                env_t = min(1.0, rot_eff / P_.Rotmax.eval())
                s['rot_env'] = _env_step(s.get('rot_env', 0.0), env_t, max(dt, 1e-3),
                                         P_.Envattack.eval(), P_.Envrelease.eval())
                rot_lin = math.radians(rot_eff) * P_.Radius.eval()   # vitesse due a la rotation (m/s)
                total = rot_lin + speed
                idx_t = rot_lin / total if total > 1e-6 else 0.0
                s['rot_idx'] = _env_step(s.get('rot_idx', 0.0), idx_t, max(dt, 1e-3),
                                         P_.Envattack.eval(), P_.Envrelease.eval())

                # declenchement : geste rapide puis arret brusque, selon l'etat de la main
                gate = P_.Triggate.eval()
                allowed = gate == 'always' or (gate == 'closed') == bool(hs['closed'])
                if kind == P_.Trigsensor.eval():
                    if speed >= P_.Trigvel.eval():
                        s['peak'] = max(s.get('peak', 0.0), speed)
                    elif s.get('peak', 0.0) > 0 and speed < P_.Trigstop.eval() * s['peak']:
                        if allowed and now - s.get('last_hit', -1e9) >= P_.Triggap.eval() / 1000.0:
                            s['hit'], s['hit_vel'], s['last_hit'] = 1, s['peak'], now
                            msgs.append((P_.Prefix.eval() + '/hit', [key, float(s['peak'])]))
                        s['peak'] = 0.0

                s.update(p=pos, v=vel, a=acc, speed=speed, acc=accn, rot=rot)

                # format R-IoT (BITalino, 22 valeurs)
                if P_.Sendriot.eval():
                    f = _add(acc, (0.0, G, 0.0))                 # force specifique (gravite incluse)
                    fs = _mul(_to_sensor(R, f), 1.0 / G)         # en g, repere du capteur
                    mag = _to_sensor(R, (0.0, 0.0, 1.0))         # "nord" fictif : vers la camera
                    q = _quat(R)
                    yaw, pitch, roll = _angles(R)
                    i = SENSORS.index((sd, kind))
                    rid = ids[i] if i < len(ids) else str(i + 1)
                    vals = list(fs) + [g / 1000.0 for g in gyro] + list(mag) + [25.0,
                            float(hs['closed']), float(s['hit']),
                            float(s['rot_env']), float(s['rot_idx'])] + list(q) + [yaw, pitch, roll, yaw]
                    msgs.append(('/' + rid + '/raw', [float(v) for v in vals]))

                if P_.Senddirect.eval():
                    msgs.append((P_.Prefix.eval() + '/' + key, [float(v) for v in _direct(s, hs)]))

    S['st'] = st

    for sd, kind in SENSORS:
        key = sd + '_' + kind
        s, hs = st.get(key, {}), st.get(sd, {})
        for n, v in zip(CHANS, _direct(s, hs)):
            scriptOp.appendChan(key + '_' + n)[0] = v

    # ---------- envoi OSC ----------
    if msgs:
        osc = P_.Oscdat.eval()
        if osc is not None and hasattr(osc, 'sendOSC'):
            for addr, args in msgs:
                osc.sendOSC(addr, args)
        elif osc is not None:
            debug('Oscdat doit être un OSC Out DAT, pas', osc.OPType)
    return

def _direct(s, hs):
    # valeurs directes, repere de la piece (sans gravite) : dans l'ordre de CHANS
    p, v, a, g = s.get('p', (0, 0, 0)), s.get('v', (0, 0, 0)), s.get('a', (0, 0, 0)), s.get('gyro', (0, 0, 0))
    return (list(p) + list(v) + list(a) + list(g) +
            [s.get('speed', 0.0), s.get('acc', 0.0), s.get('rot', 0.0),
             s.get('rot_env', 0.0), s.get('rot_idx', 0.0),
             hs.get('open', 0.0), float(hs.get('closed', 0)),
             float(s.get('hit', 0)), s.get('hit_vel', 0.0), float(s.get('valid', 0))])
