# head_pose (dans le patch : script1)
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Entrée : le DAT pose_results (points du visage 0 à 10).
# Mesure les trois rotations de la tête par rapport à une position calibrée (bouton Calibrer) :
#   yaw (tourner, « non »), pitch (lever/baisser, « oui »), roll (pencher vers l'épaule).
#   Chaque rotation : une valeur continue + un état -1 / 0 / 1 avec hystérésis.
# Sortie CHOP : head_yaw head_pitch head_roll head_yaw_state head_pitch_state head_roll_state
#   head_ok head_calibrated.
# OSC : /head (8 valeurs) : yaw pitch roll (float), yaw_state pitch_state roll_state ok calibrated (int).
# Recalibrer en début de session (tête droite, de face).
# Version du 27.10.2026.

import json, math

NOSE = 0
L_EYE, L_EYE_OUT = 2, 3
R_EYE, R_EYE_OUT = 5, 6
L_EAR, R_EAR     = 7, 8
MOUTH_L, MOUTH_R = 9, 10

# ---------- paramètres personnalisés ----------

def _float(page, name, label, default, lo, hi):
    p = page.appendFloat(name, label=label)[0]
    p.default = default
    p.val = default
    p.normMin = lo
    p.normMax = hi

def onSetupParameters(scriptOp):
    scriptOp.destroyCustomPars()

    page = scriptOp.appendCustomPage('Head')
    p = page.appendDAT('Source', label='DAT pose_results')[0]
    p.default = 'MediaPipe/pose_results'
    p.val = 'MediaPipe/pose_results'
    page.appendPulse('Calibrate', label='Calibrer (tête de face)')

    page = scriptOp.appendCustomPage('Seuils')
    _float(page, 'Smooth',       'Lissage',              0.6,  0.0, 0.95)
    _float(page, 'Minvis',       'Visibilité min',       0.5,  0.0, 1.0)
    _float(page, 'Eyegain',      'Gain des yeux (yaw)',  2.0,  1.0, 4.0)
    _float(page, 'Profilelimit', 'Limite de profil',     0.6,  0.3, 1.0)
    _float(page, 'Yawon',        'Yaw : entrée',         0.5,  0.0, 1.0)
    _float(page, 'Yawoff',       'Yaw : retour',         0.3,  0.0, 1.0)
    _float(page, 'Pitchon',      'Pitch : entrée',       0.10, 0.0, 0.5)
    _float(page, 'Pitchoff',     'Pitch : retour',       0.05, 0.0, 0.5)
    _float(page, 'Rollon',       'Roll : entrée (°)',    15.0, 0.0, 45.0)
    _float(page, 'Rolloff',      'Roll : retour (°)',    8.0,  0.0, 45.0)

    page = scriptOp.appendCustomPage('OSC')
    p = page.appendToggle('Oscsend', label='Envoyer en OSC')[0]
    p.default = True
    p.val = True
    p = page.appendDAT('Oscdat', label='DAT OSC Out')[0]
    p.default = 'oscout1'
    p.val = 'oscout1'
    p = page.appendStr('Oscaddress', label='Adresse OSC')[0]
    p.default = '/head'
    p.val = '/head'
    return

def onPulse(par):
    if par.name == 'Calibrate':
        par.owner.storage['calib_pending'] = True
    return

# ---------- outils ----------

def _hyst(v, state, on, off):
    off = min(off, on)          # le retour ne peut pas dépasser l'entrée
    if v > on:
        return 1
    if v < -on:
        return -1
    if abs(v) < off:
        return 0
    return state

def _wrap(a):
    return (a + 180.0) % 360.0 - 180.0

# ---------- calcul ----------

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    P_ = scriptOp.par
    S = scriptOp.storage

    SMOOTH   = P_.Smooth.eval()
    MIN_VIS  = P_.Minvis.eval()
    EYE_GAIN = P_.Eyegain.eval()
    PROFILE_LIMIT = P_.Profilelimit.eval()

    st = S.get('head') or {'yaw': 0.0, 'pitch': 0.0, 'roll': 0.0,
                           'ys': 0, 'ps': 0, 'rs': 0}
    neutral = S.get('neutral') or {'yaw': 0.0, 't': 0.65, 'roll': 0.0}

    p, ratio = None, 0.5625
    try:
        data = json.loads(P_.Source.eval().text)
        p = data['poseResults']['landmarks'][0]
        r = data.get('resolution', {})
        ratio = r.get('height', 720) / r.get('width', 1280)
    except Exception:
        pass

    ok = False
    if p is not None and len(p) > MOUTH_R:
        V = lambda i: p[i].get('visibility', 1.0)
        P = lambda i: (p[i]['x'], (1.0 - p[i]['y']) * ratio)

        def dist(a, b):
            (ax, ay), (bx, by) = P(a), P(b)
            return math.hypot(ax - bx, ay - by)

        def asym(a, b):
            da, db = dist(NOSE, a), dist(NOSE, b)
            return (da - db) / (da + db) if da + db > 1e-6 else 0.0

        def mid(a, b):
            (ax, ay), (bx, by) = P(a), P(b)
            return ((ax + bx) / 2, (ay + by) / 2)

        w_ear = min(V(L_EAR), V(R_EAR))
        w_eye = min(V(L_EYE_OUT), V(R_EYE_OUT))
        ok = (V(NOSE) >= MIN_VIS
              and min(V(L_EYE), V(R_EYE)) >= MIN_VIS
              and w_ear + w_eye >= MIN_VIS)

        if ok:
            # Yaw : asymétrie nez-oreilles et nez-yeux, pondérée par la visibilité
            i_ear = asym(L_EAR, R_EAR)
            i_eye = max(-1.0, min(1.0, asym(L_EYE_OUT, R_EYE_OUT) * EYE_GAIN))
            yaw_raw = (i_ear * w_ear + i_eye * w_eye) / (w_ear + w_eye)

            # Roll : angle de la ligne des yeux
            (lx, ly), (rx, ry) = P(L_EYE), P(R_EYE)
            roll_raw = math.degrees(math.atan2(ly - ry, lx - rx))

            # Pitch : position du nez le long de l'axe yeux -> bouche
            ex, ey = mid(L_EYE, R_EYE)
            mx, my = mid(MOUTH_L, MOUTH_R)
            nx, ny = P(NOSE)
            ux, uy = mx - ex, my - ey
            L2 = ux * ux + uy * uy
            t_raw = ((nx - ex) * ux + (ny - ey) * uy) / L2 if L2 > 1e-9 else neutral['t']

            # Calibration demandée : la position actuelle devient le neutre
            if S.get('calib_pending'):
                neutral = {'yaw': yaw_raw, 't': t_raw, 'roll': roll_raw}
                S['neutral'] = neutral
                S['calib_pending'] = False
                st.update(yaw=0.0, pitch=0.0, roll=0.0, ys=0, ps=0, rs=0)

            a = SMOOTH
            st['yaw'] = a * st['yaw'] + (1 - a) * (yaw_raw - neutral['yaw'])
            st['ys']  = _hyst(st['yaw'], st['ys'], P_.Yawon.eval(), P_.Yawoff.eval())

            # Pitch et roll deviennent peu fiables quand la tête est de profil
            if abs(st['yaw']) < PROFILE_LIMIT:
                st['pitch'] = a * st['pitch'] + (1 - a) * (neutral['t'] - t_raw)
                st['roll']  = a * st['roll']  + (1 - a) * _wrap(roll_raw - neutral['roll'])
                st['ps'] = _hyst(st['pitch'], st['ps'], P_.Pitchon.eval(), P_.Pitchoff.eval())
                st['rs'] = _hyst(st['roll'],  st['rs'], P_.Rollon.eval(),  P_.Rolloff.eval())

    S['head'] = st
    calibrated = bool(S.get('neutral'))

    # ---------- sortie CHOP ----------
    out = {
        'head_yaw':         st['yaw'],
        'head_pitch':       st['pitch'],
        'head_roll':        st['roll'],
        'head_yaw_state':   st['ys'],    # -1, 0, 1
        'head_pitch_state': st['ps'],
        'head_roll_state':  st['rs'],
        'head_ok':          1.0 if ok else 0.0,
        'head_calibrated':  1.0 if calibrated else 0.0,
    }
    for name, val in out.items():
        scriptOp.appendChan(name)[0] = val

    # ---------- envoi OSC ----------
    if P_.Oscsend.eval():
        osc = P_.Oscdat.eval()
        if osc is not None and hasattr(osc, 'sendOSC'):
            osc.sendOSC(P_.Oscaddress.eval(), [
                float(st['yaw']), float(st['pitch']), float(st['roll']),
                int(st['ys']), int(st['ps']), int(st['rs']),
                int(ok), int(calibrated),
            ])
        elif osc is not None:
            debug('Oscdat doit être un OSC Out DAT, pas', osc.OPType)
    return
