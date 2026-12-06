# print_helpers — trois petits outils pour imprimer dans le Textport (Option+T)
# Copier la partie voulue dans le DAT indiqué.

# =====================================================================
# 1. Execute DAT : imprime toutes les 10 s les canaux d'un CHOP
#    Activer "Frame Start". Créer à côté un Select CHOP nommé print_target
#    et glisser le CHOP à observer dans son paramètre CHOP.
# =====================================================================

INTERVAL = 10              # secondes entre deux affichages
TARGET   = 'print_target'  # le Select CHOP dans lequel on glisse le CHOP à afficher

def onFrameStart(frame):
    now  = absTime.seconds
    last = me.fetch('last_print', -INTERVAL)
    if now - last < INTERVAL:
        return
    me.store('last_print', now)

    c = op(TARGET)
    if c is None:
        print('CHOP introuvable :', TARGET)
        return

    print('---', c.numChans, 'canaux |', round(now, 1), 's')
    for ch in c.chans():
        print(ch.name, [round(v, 4) for v in ch.vals])
    return

# =====================================================================
# 2. CHOP Execute DAT : imprime un CHOP quand il change (au plus 1 frame sur PRINT_EVERY)
#    CHOPs = le CHOP à observer, Channel = *, activer "Value Change".
# =====================================================================

PRINT_EVERY = 300

def onValueChange(channel, sampleIndex, val, prev):
    f = absTime.frame
    # une seule impression par frame, même si plusieurs canaux changent
    if f % PRINT_EVERY or me.fetch('last_frame', -1) == f:
        return
    me.store('last_frame', f)

    c = channel.owner
    print('---', c.path, '|', c.numChans, 'canaux |', c.numSamples, 'échantillons')
    for ch in c.chans():
        print(ch.name, [round(v, 4) for v in ch.vals])
    return

# =====================================================================
# 3. DAT Execute : imprime le JSON d'un DAT (hand_results, pose_results) quand il change
#    DATs = le DAT à observer, activer "Table Change".
# =====================================================================

import json

PRINT_EVERY_DAT = 30   # imprime 1 frame sur 30 pour ne pas saturer le textport

def onTableChange(dat):
    if absTime.frame % PRINT_EVERY_DAT:
        return
    try:
        data = json.loads(dat.text)
    except Exception as e:
        print('JSON invalide :', e, '| contenu brut :', dat.text[:200])
        return
    print(json.dumps(data, indent=2))
    return

# Une ligne pour le Textport (noms des canaux d'un CHOP) :
#   print(' '.join(ch.name for ch in op('/project1/constant4').chans()))
