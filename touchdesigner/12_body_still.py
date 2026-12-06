# body_still
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Entrée : la sortie de body_local_feat (02), 33 échantillons, canaux x y (repère du corps)
#   et visibility (branchée en entrée, ou choisie dans "CHOP corps").
# Mesure le mouvement du corps et détecte ses arrêts, même brefs : sert à valider une posture
# reconnue dans Max (« on voit le petit arrêt »), et comme quantité de mouvement.
#   mouvement = déplacement des points choisis sur une fenêtre de temps (150 ms par défaut),
#   divisé par sa durée : une vitesse en unités de corps par seconde
#   (1 unité = la diagonale moyenne du tronc), moyenne ou maximum, lissée.
#   La fenêtre évite que le petit tremblement de MediaPipe passe pour du mouvement ;
#   immobile si le mouvement reste sous « Seuil immobile » pendant « Durée de maintien » ;
#   de nouveau en mouvement au-dessus de « Seuil mouvement » (hystérésis).
#   « Calibrer le repos » : rester immobile 2 s ; les deux seuils sont réglés d'après le tremblement mesuré
#   (seuil immobile = repos max × 1,5 ; seuil mouvement = seuil immobile × 1,8). À refaire si la caméra,
#   l'éclairage ou la distance changent.
#   Le calcul ne se fait qu'à l'arrivée d'une nouvelle donnée (indépendant de la cadence de TD).
# Sortie CHOP : 1 échantillon : motion still still_time onset valid
#   still : 0 / 1 ; onset : 1 pendant une seule cuisson, au début de l'immobilité ;
#   still_time : durée de l'immobilité en cours (s).
# Affichage avec fondu : still → Trigger CHOP (Attack 0.02, Sustain 1, Release 2) → alpha du texte.
# OSC :
#   /body/motion  motion still    à chaque nouvelle donnée (quantité de mouvement, en u/s)
#   /body/still   state(1 début, 0 fin) motion duree(s)   au début et à la fin de chaque arrêt
#     (en mode « continu », state 1 est aussi répété pendant l'arrêt).
# Dans Max : classer /body/feat en continu, garder la dernière classe stable (2 ou 3 fois de suite) ;
#   /body/still 1 = la valider ; la durée reçue avec state 0 distingue un petit arrêt d'une pose tenue ;
#   ou décider soi-même avec /body/motion (point de passage ou arrêt marqué).
# Version du 30.11.2026.

import math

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

    page = scriptOp.appendCustomPage('Still')
    page.appendCHOP('Source', label='CHOP corps (vide = entrée)')
    _str(page,   'Points',    'Points surveillés (index)', '11 12 13 14 15 16 23 24')
    _float(page, 'Minvis',    'Visibilité min',            0.5,  0.0, 1.0)
    _menu(page,  'Measure',   'Mesure', ['mean', 'max'], ['Moyenne des points', 'Point le plus rapide'], 'mean')
    _float(page, 'Window',    'Fenêtre de mesure (ms)',    150.0, 40.0, 1000.0)
    _float(page, 'Smooth',    'Lissage (ms)',              40.0, 0.0, 1000.0)
    _float(page, 'Stillon',   'Seuil immobile (u/s)',      0.08, 0.0, 1.0)
    _float(page, 'Stilloff',  'Seuil mouvement (u/s)',     0.15, 0.0, 2.0)
    _float(page, 'Hold',      'Durée de maintien (ms)',    100.0, 0.0, 2000.0)
    _float(page, 'Losstol',   'Tolérance de perte (ms)',   300.0, 0.0, 2000.0)
    page.appendPulse('Calibrate', label='Calibrer le repos (2 s immobile)')
    _float(page, 'Calfactor', 'Calibration : seuil immobile = repos ×', 1.5, 1.0, 4.0)

    page = scriptOp.appendCustomPage('OSC')
    _dat(page,    'Oscdat',   'DAT OSC Out', 'oscout2')
    _toggle(page, 'Oscsend',  'Envoyer',     True)
    _str(page,    'Addr',     'Adresse des arrêts',  '/body/still')
    _toggle(page, 'Motionsend', 'Envoyer le mouvement en continu', True)
    _str(page,    'Motionaddr', 'Adresse du mouvement', '/body/motion')
    _menu(page,   'Sendmode', 'Envoi', ['changes', 'continuous'],
          ['Début et fin', 'Continu pendant l\'immobilité'], 'changes')
    _float(page,  'Repeat',   'Intervalle en continu (ms)', 200.0, 0.0, 2000.0)
    page.appendPulse('Printnames', label='Afficher les noms OSC')
    return

def onPulse(par):
    if par.name == 'Calibrate':
        par.owner.storage['cal'] = {'t0': absTime.seconds, 'max': 0.0}
        print(par.owner.name, ': calibration, rester immobile 2 s…')
    if par.name == 'Printnames':
        print(par.owner.par.Addr.eval(), ': state(1 début, 0 fin) motion(u/s) duree(s)')
        print(par.owner.par.Motionaddr.eval(), ': motion(u/s) still(0/1)')
    return

# ---------- calcul ----------

def _points(par, n):
    return [int(s) for s in par.eval().split() if s.isdigit() and int(s) < n]

def onCook(scriptOp):
    scriptOp.clear()
    P_ = scriptOp.par
    S = scriptOp.storage
    now = absTime.seconds

    src = P_.Source.eval() or (scriptOp.inputs[0] if scriptOp.inputs else None)
    X = Y = V = None
    if src is not None and src.numSamples >= 33:
        X, Y, V = src['x'], src['y'], src['visibility']

    # points visibles : {index: (x, y)}
    pts = {}
    if X is not None and Y is not None:
        for i in _points(P_.Points, src.numSamples):
            if V is None or V[i] >= P_.Minvis.eval():
                pts[i] = (float(X[i]), float(Y[i]))

    # nouvelle donnée ? (les positions ne changent qu'à l'arrivée d'une image MediaPipe)
    key = tuple(sorted(pts.items()))
    fresh = bool(pts) and key != S.get('key')
    if fresh:
        S['key'] = key

    st = S.get('st')
    if st is None:
        st = {'hist': [], 't_prev': None, 'motion': 0.0, 'still': 0,
              't_below': None, 't_still': None, 't_seen': None, 'last_send': -1e9}
    onset = 0
    msgs = []

    if fresh:
        st['t_seen'] = now
        W = P_.Window.eval() / 1000.0
        hist = [h for h in st['hist'] if now - h[0] <= 2 * W]
        ref = None
        for h in hist:                      # la plus récente donnée vieille d'au moins W
            if now - h[0] >= W:
                ref = h
        if ref is None and hist:
            ref = hist[0]                   # début : la plus ancienne disponible
        tp = st['t_prev']
        if ref is not None and now > ref[0]:
            span = now - ref[0]
            speeds = [math.hypot(x - ref[1][i][0], y - ref[1][i][1]) / span
                      for i, (x, y) in pts.items() if i in ref[1]]
            if speeds:
                raw = max(speeds) if P_.Measure.eval() == 'max' else sum(speeds) / len(speeds)
                tau = P_.Smooth.eval() / 1000.0
                dt = now - tp if tp is not None else span
                a = 1.0 if tau <= 0 else 1.0 - math.exp(-dt / tau)
                st['motion'] += a * (raw - st['motion'])
        hist.append((now, pts))
        st['hist'], st['t_prev'] = hist, now

        m = st['motion']
        if not st['still']:
            if m < P_.Stillon.eval():
                if st['t_below'] is None:
                    st['t_below'] = now
                if (now - st['t_below']) * 1000.0 >= P_.Hold.eval():
                    st['still'], st['t_still'] = 1, now
                    onset = 1
                    msgs.append([1, m, 0.0])
            else:
                st['t_below'] = None
        elif m > P_.Stilloff.eval():
            msgs.append([0, m, now - st['t_still']])
            st['still'], st['t_below'], st['t_still'] = 0, None, None

    # perte du corps : fin de l'immobilité après la tolérance
    valid = st['t_seen'] is not None and (now - st['t_seen']) * 1000.0 <= P_.Losstol.eval()
    if not valid:
        if st['still']:
            msgs.append([0, st['motion'], now - st['t_still']])
        st.update({'hist': [], 't_prev': None, 'still': 0, 't_below': None, 't_still': None})

    # envoi continu
    if st['still'] and not onset and P_.Sendmode.eval() == 'continuous' \
            and (now - st['last_send']) * 1000.0 >= P_.Repeat.eval():
        msgs.append([1, st['motion'], now - st['t_still']])

    S['st'] = st

    # calibration du repos : mouvement maximal pendant 2 s d'immobilité
    cal = S.get('cal')
    if cal is not None:
        if fresh:
            cal['max'] = max(cal['max'], st['motion'])
        if now - cal['t0'] >= 2.0:
            on = round(max(0.01, cal['max'] * P_.Calfactor.eval()), 3)
            P_.Stillon = on
            P_.Stilloff = round(on * 1.8, 3)
            print(scriptOp.name, ': repos max', round(cal['max'], 3), 'u/s → seuil immobile', on,
                  ', seuil mouvement', P_.Stilloff.eval())
            S['cal'] = None

    still_time = (now - st['t_still']) if st['still'] else 0.0
    for name, val in (('motion', st['motion']), ('still', st['still']),
                      ('still_time', still_time), ('onset', onset), ('valid', int(valid))):
        scriptOp.appendChan(name)[0] = val

    # ---------- envoi OSC ----------
    if (msgs or fresh) and P_.Oscsend.eval():
        osc = P_.Oscdat.eval()
        if osc is None:
            return
        if not hasattr(osc, 'sendOSC'):
            debug('Oscdat doit être un OSC Out DAT, pas', osc.OPType)
            return
        if fresh and P_.Motionsend.eval():
            osc.sendOSC(P_.Motionaddr.eval(), [float(st['motion']), int(st['still'])])
        for state, m, d in msgs:
            osc.sendOSC(P_.Addr.eval(), [int(state), float(m), float(d)])
            if state:
                st['last_send'] = now
    return
