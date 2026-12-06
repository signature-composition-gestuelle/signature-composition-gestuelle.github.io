# mp_rate
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Mesure la cadence réelle des nouvelles données MediaPipe (le maillon le plus lent de la chaîne).
# Sortie CHOP : rate_hz (données/s), dt_ms, dt_max_ms (saccades), dup_ratio (contenus répétés).
# Mesurer sur pose_results puis sur hand_results, en bougeant les mains.
# Version du 09.11.2026 (mesure : ~21-25 Hz).

import time

WINDOW = 1.0   # fenêtre de mesure, en secondes

def onSetupParameters(scriptOp):
    scriptOp.destroyCustomPars()
    page = scriptOp.appendCustomPage('Rate')
    p = page.appendDAT('Source', label='DAT MediaPipe')[0]
    p.default = 'MediaPipe/pose_results'
    p.val = 'MediaPipe/pose_results'
    page.appendPulse('Resetstats', label='Remettre à zéro')
    return

def onPulse(par):
    if par.name == 'Resetstats':
        par.owner.storage['reset'] = True
    return

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    S = scriptOp.storage
    src = scriptOp.par.Source.eval()
    if src is None:
        return
    if S.get('reset'):
        S['events'] = []
        S['reset'] = False

    now = time.perf_counter()          # horloge réelle, plus fine que les frames de TD
    h = hash(src.text)
    dup = 1 if h == S.get('hash') else 0   # contenu identique au précédent
    S['hash'] = h

    # Garde les arrivées de la dernière seconde : (heure, intervalle, doublon)
    events = S.get('events', [])
    dt = now - events[-1][0] if events else 0.0
    events.append((now, dt, dup))
    events = [e for e in events if now - e[0] <= WINDOW]
    S['events'] = events

    n = len(events)
    span = events[-1][0] - events[0][0] if n > 1 else 0.0
    rate = (n - 1) / span if span > 0 else 0.0
    dts = [e[1] for e in events[1:]]

    scriptOp.appendChan('rate_hz')[0]    = rate
    scriptOp.appendChan('dt_ms')[0]      = dt * 1000
    scriptOp.appendChan('dt_max_ms')[0]  = max(dts) * 1000 if dts else 0.0
    scriptOp.appendChan('dup_ratio')[0]  = sum(e[2] for e in events) / n if n else 0.0
    return
