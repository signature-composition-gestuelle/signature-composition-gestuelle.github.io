# vue_unistroke.py
# Construit l'affichage du tracé et du résultat de 14_unistroke dans l'image de comp7 (mode Perform).
#
# Utilisation : coller ce code dans un Text DAT de /project1, puis clic droit › Run Script.
# Annulable avec Cmd+Z. Le script ne modifie rien d'autre que les entrées ajoutées à comp2 et comp7.
#
# Ce qu'il crée :
#   - vue_unistroke (Base COMP) : reçoit script_unistroke, dessine le trait (ruban de polygones,
#     caméra orthographique en coordonnées image corrigées) et le texte du résultat ;
#     sorties : out_trait (TOP) et out_texte (TOP) ;
#   - out_trait est ajouté en entrée de comp2 (avant flip1 : le trait est retourné avec la vidéo) ;
#   - out_texte est ajouté en entrée de comp7 (après flip1 : le texte reste lisible) ;
#   - chopexec_unistroke : garde script_unistroke actif même quand rien ne le regarde.
# Couleurs : blanc = en train de dessiner, vert = reconnu, orange = inconnu ou ambigu,
#            rouge = annulé, bleu = appris ; violet = plus ancien tracé en attente (mode À valider).
# Si vue_unistroke existe déjà, le script la complète (tracé en attente, texte sur deux lignes)
# sans toucher aux branchements.
# Version du 02.12.2026 23:55
# Historique :
#   02.12.2026 21:00  première version
#   02.12.2026 23:55  tracé en attente (violet) et texte de la file ; mise à jour d'une vue existante

RESEAU = '/project1'
UNISTROKE = 'script_unistroke'   # le Script CHOP de 14_unistroke
COMP_TRAIT = 'comp2'             # reçoit le trait (même miroir que la vidéo)
COMP_TEXTE = 'comp7'             # reçoit le texte
LARGEUR = 0.004                  # épaisseur du trait (fraction de la largeur de l'image)
TAILLE_TEXTE = 56

COULEURS = '[(1,1,1),(1,1,1),(0.3,0.9,0.4),(1,0.6,0.1),(1,0.3,0.3),(0.4,0.7,1)]'

CODE_TRAIT = '''# trait : ruban de quadrilatères le long des points %(cx)s %(cy)s de null1 (vue_unistroke)
import math
LARGEUR = %(w)r

def onCook(scriptOp):
    scriptOp.clear()
    c = parent(2).op('null1')
    if c is None or c.numSamples < 2 or c['%(cond)s'] is None or c['%(cond)s'][0] <= 0:
        return
    if c['%(cx)s'] is None:
        return
    tx, ty = c['%(cx)s'], c['%(cy)s']
    w = LARGEUR / 2.0
    for i in range(1, c.numSamples):
        x0, y0, x1, y1 = tx[i - 1], ty[i - 1], tx[i], ty[i]
        dx, dy = x1 - x0, y1 - y0
        n = math.hypot(dx, dy)
        if n < 1e-9:
            continue
        ox, oy = -dy / n * w, dx / n * w
        poly = scriptOp.appendPoly(4, closed=True, addPoints=True)
        for k, (x, y) in enumerate(((x0 - ox, y0 - oy), (x1 - ox, y1 - oy),
                                    (x1 + ox, y1 + oy), (x0 + ox, y0 + oy))):
            poly[k].point.x, poly[k].point.y, poly[k].point.z = x, y, 0.0
    return
'''
VIOLET = (0.75, 0.45, 1.0)
TEXTE = ("op('%s').fetch('label', '') + '\\n' + op('%s').fetch('qlabel', '') "
         "if op('null1')['labelid'] is not None else ''")


def geo_trait(vue, nom, cx, cy, cond, mat, x, y):
    geo = vue.create(geometryCOMP, nom)
    geo.nodeX, geo.nodeY = x, y
    for c in list(geo.children):
        c.destroy()
    trait = geo.create(scriptSOP, 'trait')
    cb = trait.par.callbacks.eval()                 # DAT de callbacks créé avec le Script SOP ?
    if cb is None:
        cb = geo.create(textDAT, 'trait_callbacks')
        trait.par.callbacks = cb
    cb.text = CODE_TRAIT % {'cx': cx, 'cy': cy, 'cond': cond, 'w': LARGEUR}
    cb.nodeX, cb.nodeY = 0, -150
    trait.render = True
    trait.display = True
    geo.par.material = mat
    return geo


def completer(vue, uni):
    # ajoute à une vue existante ce qui manque : tracé en attente, texte sur deux lignes
    if vue.op('geo_attente') is None:
        mat = vue.create(constantMAT, 'couleur_attente')
        mat.nodeX, mat.nodeY = 200, -650
        mat.par.colorr, mat.par.colorg, mat.par.colorb = VIOLET
        geo_trait(vue, 'geo_attente', 'qx', 'qy', 'qn', mat, 200, -650 + 150)
        print('vue_unistroke : tracé en attente ajouté (geo_attente)')
    rnd = vue.op('render_trait')
    if rnd is not None:
        rnd.par.geometry = 'geo_trait geo_attente'
    txt = vue.op('texte')
    if txt is not None:
        txt.par.text.expr = TEXTE % (uni.path, uni.path)
    print('vue_unistroke : vue existante complétée')


def couleur(chemin_chop, k):
    c = "op('%s')['state']" % chemin_chop
    return "%s[int(%s.eval()) if %s is not None else 0][%d]" % (COULEURS, c, c, k)


def construire():
    reseau = op(RESEAU)
    uni = reseau.op(UNISTROKE)
    ctrait, ctexte = reseau.op(COMP_TRAIT), reseau.op(COMP_TEXTE)
    manque = [n for n, o in ((UNISTROKE, uni), (COMP_TRAIT, ctrait), (COMP_TEXTE, ctexte)) if o is None]
    if manque:
        print('vue_unistroke : ARRÊT, introuvable dans', RESEAU, ':', ', '.join(manque))
        return
    if reseau.op('vue_unistroke') is not None:
        completer(reseau.op('vue_unistroke'), uni)
        return

    try:
        ui.undo.startBlock('Construire vue_unistroke')
    except Exception:
        pass
    try:
        vue = reseau.create(baseCOMP, 'vue_unistroke')
        vue.nodeX, vue.nodeY = uni.nodeX + 250, uni.nodeY
        vue.color = (0.3, 0.45, 0.6)
        vue.comment = 'Trait et résultat de unistroke ; out_trait -> %s, out_texte -> %s' % (COMP_TRAIT, COMP_TEXTE)

        cin = vue.create(inCHOP, 'in1')
        cin.nodeX, cin.nodeY = 0, 0
        cnull = vue.create(nullCHOP, 'null1')
        cnull.nodeX, cnull.nodeY = 200, 0
        cin.outputConnectors[0].connect(cnull.inputConnectors[0])

        cam = vue.create(cameraCOMP, 'cam1')
        cam.nodeX, cam.nodeY = 0, -250
        cam.par.projection = 'ortho'
        cam.par.orthowidth = 1.0
        cam.par.tx, cam.par.ty, cam.par.tz = 0.5, 0.5 * 720 / 1280, 1.0

        mat = vue.create(constantMAT, 'couleur')
        mat.nodeX, mat.nodeY = 200, -450
        for k, nom in enumerate(('colorr', 'colorg', 'colorb')):
            getattr(mat.par, nom).expr = couleur('null1', k)

        geo = geo_trait(vue, 'geo_trait', 'tx', 'ty', 'state', mat, 200, -250)

        rnd = vue.create(renderTOP, 'render_trait')
        rnd.nodeX, rnd.nodeY = 400, -250
        rnd.par.camera = cam
        rnd.par.geometry = geo
        rnd.par.resolutionw, rnd.par.resolutionh = 1280, 720
        out_trait = vue.create(outTOP, 'out_trait')
        out_trait.nodeX, out_trait.nodeY = 600, -250
        rnd.outputConnectors[0].connect(out_trait.inputConnectors[0])

        txt = vue.create(textTOP, 'texte')
        txt.nodeX, txt.nodeY = 400, -500
        txt.par.resolutionw, txt.par.resolutionh = 1280, 720
        txt.par.text.expr = TEXTE % (uni.path, uni.path)
        txt.par.fontsizex = TAILLE_TEXTE
        txt.par.alignx, txt.par.aligny = 'center', 'bottom'
        txt.par.positiony = 40
        for k, nom in enumerate(('fontcolorr', 'fontcolorg', 'fontcolorb')):
            getattr(txt.par, nom).expr = couleur('null1', k)
        out_texte = vue.create(outTOP, 'out_texte')
        out_texte.nodeX, out_texte.nodeY = 600, -500
        txt.outputConnectors[0].connect(out_texte.inputConnectors[0])

        # entrée : script_unistroke
        uni.outputConnectors[0].connect(vue.inputConnectors[0])

        # sorties vers comp2 et comp7 (nouvelle entrée à la fin)
        def sortie(nom):
            for c in vue.outputConnectors:
                if c.outOP is not None and c.outOP.name == nom:
                    return c
            return None
        for nom, dest in (('out_trait', ctrait), ('out_texte', ctexte)):
            c = sortie(nom)
            n = len(dest.inputs)
            try:
                c.connect(dest.inputConnectors[n])
                print('vue_unistroke : %s -> %s (entrée %d)' % (nom, dest.name, n))
            except Exception as e:
                print('vue_unistroke : brancher %s sur %s à la main (%s)' % (nom, dest.name, e))

        # garder script_unistroke actif
        if reseau.op('chopexec_unistroke') is None:
            ce = reseau.create(chopexecuteDAT, 'chopexec_unistroke')
            ce.nodeX, ce.nodeY = uni.nodeX, uni.nodeY - 150
            ce.par.chop = uni
            try:
                ce.par.valuechange = True
            except Exception:
                pass
        completer(vue, uni)
        print('vue_unistroke : terminé. Dessinez : le trait apparaît dans comp7 (blanc pendant le tracé).')
    finally:
        try:
            ui.undo.endBlock()
        except Exception:
            pass


construire()
