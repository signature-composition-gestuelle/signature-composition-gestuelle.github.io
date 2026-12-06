# body3d_axes
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Rôle : dessiner le repère du tronc (celui de body3d_feat) sur l'image et le squelette.
# Entrée : le DAT pose_results (landmarks image pour l'origine, worldLandmarks pour les axes).
# Sortie CHOP : 1 échantillon : origin_x origin_y, puis X_x X_y X_z, Y_x Y_y Y_z, Z_x Z_y Z_z
#   (extrémités des axes, en coordonnées image comme pose_image).
# Dans le rendu : 3 Line SOP (Point A = origine, Point B = extrémité), X rouge, Y vert, Z bleu.
# Z (vers l'avant) paraît court de face et s'allonge quand le buste tourne.
# Version du 28.10.2026.

import json, math

LS, RS, LH, RH = 11, 12, 23, 24

def _float(page, name, label, default, lo, hi):
    p = page.appendFloat(name, label=label)[0]
    p.default = default
    p.val = default
    p.normMin = lo
    p.normMax = hi

def onSetupParameters(scriptOp):
    scriptOp.destroyCustomPars()
    page = scriptOp.appendCustomPage('Axes')
    p = page.appendDAT('Source', label='DAT pose_results')[0]
    p.default = 'MediaPipe/pose_results'
    p.val = 'MediaPipe/pose_results'
    _float(page, 'Length', 'Longueur des axes', 0.1, 0.01, 0.5)
    p = page.appendToggle('Mirrorx', label='Miroir de x')[0]
    p.default = False
    p.val = False
    return

def _sub(a, b):   return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _mid(a, b):   return ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
def _mul(a, s):   return (a[0] * s, a[1] * s, a[2] * s)
def _dot(a, b):   return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def _cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

def _unit(a):
    n = math.sqrt(_dot(a, a))
    return _mul(a, 1.0 / n) if n > 1e-9 else (0.0, 0.0, 0.0)

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.numSamples = 1
    P_ = scriptOp.par
    try:
        data = json.loads(P_.Source.eval().text)
        img = data['poseResults']['landmarks'][0]
        w   = data['poseResults']['worldLandmarks'][0]
        r = data.get('resolution', {})
        ratio = r.get('height', 720) / r.get('width', 1280)
    except Exception:
        return

    # Repère du tronc dans les worldLandmarks (même calcul que body3d_feat)
    W = lambda i: (w[i]['x'], w[i]['y'], w[i]['z'])
    X = _unit(_sub(W(LS), W(RS)))
    up = _sub(_mid(W(LS), W(RS)), _mid(W(LH), W(RH)))
    Y = _unit(_sub(up, _mul(X, _dot(up, X))))
    Z = _cross(X, Y)

    # Origine : centre du tronc en coordonnées image (comme le squelette)
    ax = sum(img[i]['x'] for i in (LS, RS, LH, RH)) / 4.0
    ay = (1.0 - sum(img[i]['y'] for i in (LS, RS, LH, RH)) / 4.0) * ratio
    sx = 1.0
    if P_.Mirrorx.eval():
        ax, sx = 1.0 - ax, -1.0

    L = P_.Length.eval()
    scriptOp.appendChan('origin_x')[0] = ax
    scriptOp.appendChan('origin_y')[0] = ay
    for name, A in (('X', X), ('Y', Y), ('Z', Z)):
        # Extrémité de l'axe : x inchangé, y inversé, z conservé pour info
        scriptOp.appendChan(name + '_x')[0] = ax + sx * A[0] * L
        scriptOp.appendChan(name + '_y')[0] = ay - A[1] * L
        scriptOp.appendChan(name + '_z')[0] = -A[2] * L
    return
