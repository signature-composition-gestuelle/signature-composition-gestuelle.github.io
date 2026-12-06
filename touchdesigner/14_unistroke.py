# unistroke
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Entrée : le Script CHOP de 10_draw_stroke (paramètre « draw_stroke »), lu par sa mémoire (storage).
# Reconnaissance $1 Unistroke (Wobbrock et al. 2007), même calcul que max/unistroke.js :
#   rééchantillonnage à N points, (rotation), échelle uniforme, centrage, distance moyenne aux modèles,
#   score = 1 − distance / (½ diagonale) ; « unknown » sous le seuil de rejet, « ambiguous » si l'écart
#   entre le 1er et le 2e est trop faible.
# Modèles : un fichier JSON par pièce, <dossier>/<pièce>.json (dossier par défaut « gestes » à côté du
#   projet, ou chemin complet), enregistré à chaque changement ; points bruts gardés (N et la rotation
#   peuvent changer ensuite). Lexique : <dossier>/lexique/<geste>.json, un fichier par geste (même format).
#   Gestes actifs : seuls ces gestes sont reconnus (vide ou * = tous) ; Gestes connus et Lexique : listes
#   en lecture seule. Import par nom (pièce du dossier, puis lexique) ou chemin, en fusion ou remplacement,
#   y compris un fichier de Max (unistroke.js savedict puis [dict] write). Noms de gestes sans espace.
# Apprentissage (page Apprendre, « Mode d'apprentissage ») :
#   Non : reconnaissance seule ; À valider : chaque tracé accepté par draw_stroke entre dans une file
#   d'attente (rien n'est écrasé, la vidéo peut continuer) ; Accepter = apprendre le plus ancien sous le nom
#   en cours, Refuser = le jeter ; Tout apprendre : chaque tracé est appris sans validation.
#   La file est visible dans la table « unistroke_attente » et dans la vue (tracé violet + texte).
# Sortie CHOP (pour l'affichage) : tx ty = trait en cours, ou dernier tracé pendant « Durée d'affichage »,
#   en coordonnées image corrigées ; state (0 rien, 1 dessin, 2 reconnu, 3 inconnu ou ambigu,
#   4 annulé, 5 appris), score, margin, models, labelid ; qx qy = plus ancien tracé en attente, qn = taille
#   de la file ; textes affichés : storage['label'] (résultat) et storage['qlabel'] (file d'attente).
# OSC (côté : 0 = gauche, 1 = droite) :
#   /unistroke/result côté nom score écart meilleur   (nom = meilleur, unknown, ambiguous ou none)
#   /unistroke/top    côté nom1 score1 nom2 score2 nom3 score3
#   /unistroke/vector côté x1 y1 ... xN yN            (si activé : vecteur normalisé pour FluCoMa)
#   /unistroke/learned nom nombre_d_exemples
#   /unistroke/models  nombre_de_modèles nombre_de_classes
#   /unistroke/queue   taille_de_la_file meilleur score   (mode À valider, à chaque changement de la file)
#   /unistroke/stroke  côté nom score n x1 y1 ... xn yn   (si activé : le tracé dans le repère du tracé,
#                      à la fin de chaque tracé, reconnu ou non)
#   /unistroke/known   noms…   /unistroke/active noms… (vide = tous)   /unistroke/lexicon noms…
# Version du 03.12.2026 13:00
# Historique :
#   02.12.2026 21:00  première version (port de max/unistroke.js, modèles JSON par pièce, import, FluCoMa)
#   02.12.2026 21:15  import : doublons reconnus malgré l'arrondi du fichier
#   02.12.2026 23:30  aucun changement de calcul (en-tête daté)
#   02.12.2026 23:55  mode d'apprentissage À valider (file d'attente, Accepter / Refuser), remplace
#                     « Apprendre chaque nouveau tracé » (refaire Setup Parameters)
#   03.12.2026 00:00  (correctif) plus de store()/fetch() pendant le calcul : boucle de dépendance
#                     comp7 -> vue_unistroke -> script_unistroke ; les textes sont lus dans storage
#   03.12.2026 00:05  bouton Refuser renommé Refuse (le nom Reject était déjà pris par le score minimal)
#   03.12.2026 00:10  qn = taille réelle de la file quel que soit le mode ; la table indique le mode
#                     et se met à jour quand le mode change
#   03.12.2026 11:00  fichiers <pièce>.json (ancien unistroke_<pièce>.json renommé), dossier libre, lexique
#                     (exporter, ajouter, retirer), renommer un geste, gestes actifs / connus / lexique,
#                     import par nom, /unistroke/stroke, interrupteur vers Max (refaire Setup Parameters)
#   03.12.2026 12:35  Enregistrer, Enregistrer sous (nouvelle pièce, avec Remplacer) (refaire Setup Parameters)
#   03.12.2026 12:50  Setup Parameters garde les réglages ; nombre de tracés en attente affiché (Queuecount) ;
#                     taille max de la file en bas de la page Apprendre
#   03.12.2026 13:00  (correctif) Setup Parameters : lecture seule réglée après la création de tous les champs

import json, math, os, random, datetime

PHI = 0.5 * (-1.0 + math.sqrt(5.0))
ANGLE_RANGE = math.radians(45.0)
ANGLE_PREC = math.radians(2.0)
HALF_DIAG = 0.5 * math.sqrt(2.0)
MIN_POINTS = 5
FORMAT = 'signature-unistroke'
STATES = {'none': 0, 'drawing': 1, 'ok': 2, 'unknown': 3, 'cancel': 4, 'learned': 5}

# ---------- paramètres ----------

def _float(page, name, label, default, lo, hi):
    p = page.appendFloat(name, label=label)[0]
    p.default = default
    p.val = default
    p.normMin = lo
    p.normMax = hi

def _int(page, name, label, default, lo, hi):
    p = page.appendInt(name, label=label)[0]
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

def _op(page, name, label, default, kind):
    p = getattr(page, 'append' + kind)(name, label=label)[0]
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

    page = scriptOp.appendCustomPage('Source')
    _op(page, 'Drawop', 'draw_stroke (Script CHOP)', 'script_draw_stroke', 'CHOP')
    _menu(page, 'Side', 'Tracés de la main', ['both', 'r', 'l'], ['Les deux', 'Droite', 'Gauche'], 'both')

    page = scriptOp.appendCustomPage('Modèles')
    _str(page, 'Piece', 'Pièce', 'OpenWork')
    _str(page, 'Folder', 'Dossier (relatif au projet, ou chemin complet)', 'gestes')
    _str(page, 'Active', 'Gestes actifs (vide ou * = tous)', '')
    _str(page, 'Known', 'Gestes connus (pièce chargée)', '')
    _str(page, 'Lexicon', 'Lexique (gestes disponibles)', '')
    page.appendPulse('Reload', label='Recharger le fichier')
    page.appendPulse('Save', label='Enregistrer (déjà automatique à chaque changement)')
    _str(page, 'Saveas', 'Enregistrer sous (nom de pièce)', '')
    _toggle(page, 'Saveasreplace', 'Remplacer si la pièce existe', False)
    page.appendPulse('Saveasgo', label='Enregistrer sous')
    page.appendPulse('Printmodels', label='Afficher les modèles')

    page = scriptOp.appendCustomPage('Apprendre')
    _str(page, 'Name', 'Nom du geste', 'geste1')
    _menu(page, 'Learnmode', "Mode d'apprentissage", ['off', 'validate', 'auto'],
          ['Non (reconnaissance seule)', 'À valider (file d\'attente)', 'Tout apprendre'], 'off')
    _int(page, 'Queuecount', 'Tracés en attente (file)', 0, 0, 200)
    page.appendPulse('Accept', label='Accepter (apprend le plus ancien en attente)')
    page.appendPulse('Refuse', label='Refuser (jette le plus ancien en attente)')
    page.appendPulse('Acceptall', label='Tout accepter')
    page.appendPulse('Clearqueue', label="Vider la file d'attente")
    page.appendPulse('Learn', label='Apprendre le dernier tracé')
    page.appendPulse('Undo', label='Retirer le dernier modèle appris')
    page.appendPulse('Forget', label='Retirer ce geste de la pièce (tous ses exemples)')
    _str(page, 'Newname', 'Nouveau nom', '')
    page.appendPulse('Rename', label='Renommer ce geste (réunit si le nom existe)')
    _toggle(page, 'Allowclear', 'Autoriser « Tout effacer »', False)
    page.appendPulse('Clear', label='Tout effacer')
    _int(page, 'Queuemax', "Taille max de la file (tracés gardés au plus)", 30, 1, 200)

    page = scriptOp.appendCustomPage('Lexique')
    _str(page, 'Exportname', 'Nom dans le lexique (vide = même nom)', '')
    _toggle(page, 'Exportreplace', 'Remplacer dans le lexique', False)
    page.appendPulse('Exportlex', label='Exporter ce geste vers le lexique')
    _str(page, 'Addnames', 'Gestes à ajouter (noms séparés par des espaces)', '')
    page.appendPulse('Addlex', label='Ajouter du lexique à la pièce')
    _str(page, 'Importfile', 'Fichier à importer (nom ou chemin)', '')
    _menu(page, 'Importmode', 'Mode', ['merge', 'replace'],
          ['Fusionner avec les modèles actuels', 'Remplacer les modèles actuels'], 'merge')
    page.appendPulse('Import', label='Importer')

    page = scriptOp.appendCustomPage('Reconnaissance')
    _int(page,    'Npoints',   'Nombre de points (N)', 32, 8, 128)
    _toggle(page, 'Rotate',    'Insensible à la rotation (±45°)', False)
    _float(page,  'Reject',    'Score minimal (sinon unknown)', 0.88, 0.0, 1.0)
    _float(page,  'Minmargin', 'Écart minimal 1er − 2e (sinon ambiguous)', 0.05, 0.0, 0.5)
    _toggle(page, 'Strictframe', 'Ignorer les modèles faits avec un autre repère ou miroir', True)

    page = scriptOp.appendCustomPage('FluCoMa')
    _int(page,   'Augment',  'Variantes par modèle', 10, 0, 100)
    _float(page, 'Augangle', 'Rotation des variantes (°)', 8.0, 0.0, 45.0)
    _float(page, 'Augscale', 'Étirement des variantes', 0.1, 0.0, 0.5)
    _float(page, 'Augnoise', 'Bruit des variantes', 0.01, 0.0, 0.1)
    _float(page, 'Augtrim',  'Début et fin rognés (fraction)', 0.05, 0.0, 0.3)
    page.appendPulse('Exportds', label='Exporter dataset + labels (fluid.dataset~)')

    page = scriptOp.appendCustomPage('OSC')
    _op(page, 'Oscdat', 'DAT OSC Out', 'oscout2', 'DAT')
    _toggle(page, 'Oscsend',    'Envoyer vers Max', True)
    _toggle(page, 'Sendstroke', 'Envoyer le tracé avec le résultat', True)
    _toggle(page, 'Sendvector', 'Envoyer le vecteur normalisé', False)
    _str(page, 'Addr', 'Préfixe OSC', '/unistroke')
    page.appendPulse('Printnames', label='Afficher les formats OSC')

    page = scriptOp.appendCustomPage('Affichage')
    _float(page, 'Holdtime', "Durée d'affichage du dernier tracé (s)", 3.0, 0.0, 30.0)
    for nm in ('Known', 'Lexicon', 'Queuecount'):            # lecture seule (une fois tous créés)
        getattr(scriptOp.par, nm).readOnly = True
    n = _restore_values(scriptOp, kept)
    if kept:
        print('%s : Setup Parameters, %d réglages gardés' % (scriptOp.name, n))
    return

# ---------- géométrie $1 (identique à max/unistroke.js) ----------

def _dist(a, b):
    return math.hypot(b[0] - a[0], b[1] - a[1])

def _path_length(pts):
    return sum(_dist(pts[i - 1], pts[i]) for i in range(1, len(pts)))

def _centroid(pts):
    n = float(len(pts))
    return (sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n)

def _resample(points, n):
    L = _path_length(points)
    if L <= 1e-9:
        return None
    I = L / (n - 1)
    D = 0.0
    src = [tuple(p) for p in points]
    out = [src[0]]
    i = 1
    while i < len(src):
        d = _dist(src[i - 1], src[i])
        if d > 0 and D + d >= I:
            t = (I - D) / d
            q = (src[i - 1][0] + t * (src[i][0] - src[i - 1][0]),
                 src[i - 1][1] + t * (src[i][1] - src[i - 1][1]))
            out.append(q)
            src.insert(i, q)
            D = 0.0
        else:
            D += d
        i += 1
    last = src[-1]
    while len(out) < n:
        out.append(last)
    return out[:n]

def _rotate_by(pts, a):
    c = _centroid(pts)
    co, si = math.cos(a), math.sin(a)
    return [((p[0] - c[0]) * co - (p[1] - c[1]) * si + c[0],
             (p[0] - c[0]) * si + (p[1] - c[1]) * co + c[1]) for p in pts]

def _indicative_angle(pts):
    c = _centroid(pts)
    return math.atan2(c[1] - pts[0][1], c[0] - pts[0][0])

def _bbox(pts):
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return (min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys))

def _scale_uniform(pts):
    b = _bbox(pts)
    s = max(b[2], b[3])
    if s <= 1e-9:
        s = 1.0
    return [(p[0] / s, p[1] / s) for p in pts]

def _translate_to_origin(pts):
    c = _centroid(pts)
    return [(p[0] - c[0], p[1] - c[1]) for p in pts]

def _normalize(points, n, rotate):
    pts = _resample(points, n)
    if not pts:
        return None
    if rotate:
        pts = _rotate_by(pts, -_indicative_angle(pts))
    return _translate_to_origin(_scale_uniform(pts))

def _path_distance(a, b):
    return sum(_dist(a[i], b[i]) for i in range(len(a))) / len(a)

def _distance_at_best_angle(pts, T, a, b, prec):
    f = lambda ang: _path_distance(_rotate_by(pts, ang), T)
    x1 = PHI * a + (1 - PHI) * b; f1 = f(x1)
    x2 = (1 - PHI) * a + PHI * b; f2 = f(x2)
    while abs(b - a) > prec:
        if f1 < f2:
            b, x2, f2 = x2, x1, f1
            x1 = PHI * a + (1 - PHI) * b; f1 = f(x1)
        else:
            a, x1, f1 = x1, x2, f2
            x2 = (1 - PHI) * a + PHI * b; f2 = f(x2)
    return min(f1, f2)

def _recognize_all(pts, templates, rotate):
    # meilleur score par classe, trié du plus proche au plus éloigné
    best = {}
    for t in templates:
        if not t.get('norm'):
            continue
        d = (_distance_at_best_angle(pts, t['norm'], -ANGLE_RANGE, ANGLE_RANGE, ANGLE_PREC)
             if rotate else _path_distance(pts, t['norm']))
        if t['name'] not in best or d < best[t['name']]:
            best[t['name']] = d
    out = [(name, max(0.0, 1.0 - d / HALF_DIAG)) for name, d in best.items()]
    out.sort(key=lambda e: -e[1])
    return out

def _augment(src, P_):
    n = len(src)
    trim = P_.Augtrim.eval()
    c0 = int(random.random() * trim * n)
    c1 = int(random.random() * trim * n)
    pts = src[c0:max(c0 + MIN_POINTS, n - c1)]
    c, b = _centroid(pts), _bbox(pts)
    size = max(b[2], b[3], 1e-9)
    r = lambda: random.random() * 2 - 1
    a = math.radians(r() * P_.Augangle.eval())
    sx, sy = 1 + r() * P_.Augscale.eval(), 1 + r() * P_.Augscale.eval()
    co, si, nz = math.cos(a), math.sin(a), P_.Augnoise.eval() * size
    out = []
    for p in pts:
        dx, dy = (p[0] - c[0]) * sx, (p[1] - c[1]) * sy
        out.append((dx * co - dy * si + r() * nz, dx * si + dy * co + r() * nz))
    return out

# ---------- modèles et fichier ----------

def _folder(P_):
    folder = P_.Folder.eval().strip() or 'gestes'
    folder = os.path.expanduser(folder)
    if not os.path.isabs(folder):
        folder = os.path.join(project.folder, folder)
    return folder

def _path(P_):
    return os.path.join(_folder(P_), (P_.Piece.eval().strip() or 'piece') + '.json')

def _lexdir(P_):
    return os.path.join(_folder(P_), 'lexique')

def _clean(name):
    # nom de geste : sans espace (remplacées par _)
    return '_'.join(str(name).split())

def _names(txt):
    return [n for n in str(txt).split() if n]

def _active(P_):
    # ensemble des gestes actifs, ou None = tous
    a = _names(P_.Active.eval())
    return None if not a or '*' in a else set(a)

def _set_ro(scriptOp, name, val):
    # écrit un paramètre en lecture seule (Gestes connus, Lexique) s'il a changé
    p = getattr(scriptOp.par, name, None)
    if p is None or p.eval() == val:
        return
    p.readOnly = False
    p.val = val
    p.readOnly = True

def _lexicon_names(P_):
    d = _lexdir(P_)
    try:
        return sorted(os.path.splitext(n)[0] for n in os.listdir(d) if n.endswith('.json'))
    except Exception:
        return []

def _write_templates(path, templates, piece):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    arr = [{'name': t['name'], 'raw': [round(v, 5) for p in t['raw'] for v in p],
            'side': t.get('side', ''), 'frame': t.get('frame', ''), 'mirror': t.get('mirror', None),
            'date': t.get('date', '')} for t in templates]
    obj = {'format': FORMAT, 'version': 1, 'piece': piece,
           'saved': datetime.datetime.now().isoformat(timespec='seconds'), 'templates': arr}
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)

def _merge(cur, new):
    # ajoute les modèles de new absents de cur ; renvoie le nombre ajouté
    key_of = lambda t: (t['name'], tuple(round(v, 5) for p in t['raw'] for v in p))
    seen = set(key_of(t) for t in cur)
    added = 0
    for t in new:
        k = key_of(t)
        if k not in seen:
            cur.append(t)
            seen.add(k)
            added += 1
    return added

def _resolve(P_, name):
    # nom ou chemin -> fichier : chemin complet, pièce du dossier, puis geste du lexique
    name = name.strip()
    if not name:
        return None
    cands = [os.path.expanduser(name)] if (os.sep in name or name.endswith('.json')) else []
    base = name if name.endswith('.json') else name + '.json'
    cands += [os.path.join(_folder(P_), base), os.path.join(_lexdir(P_), base)]
    for c in cands:
        if not os.path.isabs(c):
            c = os.path.join(project.folder, c)
        if os.path.exists(c):
            return c
    return None

def _pairs(raw):
    # liste plate [x1, y1, ...] ou liste de paires -> [(x, y)]
    if raw and isinstance(raw[0], (list, tuple)):
        return [(float(p[0]), float(p[1])) for p in raw]
    return [(float(raw[k]), float(raw[k + 1])) for k in range(0, len(raw) - 1, 2)]

def _read_templates(path):
    with open(path, 'r', encoding='utf-8') as f:
        obj = json.load(f)
    arr = obj.get('templates', []) if isinstance(obj, dict) else obj
    if isinstance(arr, dict):                       # un seul modèle dans un dict de Max
        arr = [arr]
    out = []
    for t in arr:
        try:
            pts = _pairs(t.get('raw', []))
        except Exception:
            continue
        if len(pts) >= MIN_POINTS and t.get('name') is not None:
            out.append({'name': str(t['name']), 'raw': pts, 'side': t.get('side', ''),
                        'frame': t.get('frame', ''), 'mirror': t.get('mirror', None),
                        'date': t.get('date', '')})
    return out

def _save(scriptOp):
    P_, S = scriptOp.par, scriptOp.storage
    path = _path(P_)
    _write_templates(path, S.get('templates', []), P_.Piece.eval())
    S['loaded'] = path

def _rebuild(scriptOp):
    P_, S = scriptOp.par, scriptOp.storage
    n, rot = int(P_.Npoints.eval()), bool(P_.Rotate.eval())
    for t in S.get('templates', []):
        t['norm'] = _normalize(t['raw'], n, rot)
    S['normkey'] = (n, rot)

def _load(scriptOp, quiet=False):
    P_, S = scriptOp.par, scriptOp.storage
    path = _path(P_)
    S['loaded'] = path
    old = os.path.join(_folder(P_), 'unistroke_' + (P_.Piece.eval().strip() or 'piece') + '.json')
    if not os.path.exists(path) and os.path.exists(old):    # ancien nom de fichier (avant le 03.12.2026)
        try:
            os.rename(old, path)
            print('unistroke : fichier renommé', old, '->', path)
        except Exception as e:
            path = old
            print('unistroke : ancien fichier utilisé tel quel (%s)' % e)
    if not os.path.exists(path):
        S['templates'] = []
        if not quiet:
            print('unistroke : pas encore de fichier', path, '(il sera créé au premier modèle appris)')
    else:
        try:
            S['templates'] = _read_templates(path)
        except Exception as e:
            S['templates'] = []
            print('unistroke : fichier illisible', path, ':', e)
            return
        if not quiet:
            print('unistroke : %d modèles chargés depuis %s' % (len(S['templates']), path))
    _rebuild(scriptOp)
    _announce(scriptOp)

def _classes(templates):
    counts = {}
    for t in templates:
        counts[t['name']] = counts.get(t['name'], 0) + 1
    return counts

def _announce(scriptOp):
    # nombre de modèles, gestes connus, actifs et lexique : paramètres en lecture seule et OSC
    P_ = scriptOp.par
    tp = scriptOp.storage.get('templates', [])
    known = sorted(_classes(tp))
    lex = _lexicon_names(P_)
    _set_ro(scriptOp, 'Known', ' '.join(known))
    _set_ro(scriptOp, 'Lexicon', ' '.join(lex))
    act = _active(P_)
    _send(scriptOp, [('/models', [len(tp), len(known)]), ('/known', known),
                     ('/active', sorted(act) if act is not None else []), ('/lexicon', lex)])
    missing = sorted(act - set(known)) if act is not None else []
    if missing:
        print('unistroke : gestes actifs absents de la pièce :', ' '.join(missing))

# ---------- OSC et affichage ----------

def _send(scriptOp, msgs):
    P_ = scriptOp.par
    if not msgs or not P_.Oscsend.eval():
        return
    osc = P_.Oscdat.eval()
    if osc is None or not hasattr(osc, 'sendOSC'):
        return
    pre = P_.Addr.eval()
    for addr, args in msgs:
        osc.sendOSC(pre + addr, args)

def _show(scriptOp, img, state, label):
    S = scriptOp.storage
    S['show'] = {'img': list(img or []), 'state': STATES[state], 't': absTime.seconds}
    S['labelid'] = S.get('labelid', 0) + 1
    scriptOp.storage['label'] = label

# ---------- actions ----------

def _learn(scriptOp, stroke, name=None):
    P_, S = scriptOp.par, scriptOp.storage
    if not stroke:
        print('unistroke : rien à apprendre, dessinez d\'abord un tracé')
        return
    raw_name = (name or P_.Name.eval()).strip()
    name = _clean(raw_name)
    if not name:
        print('unistroke : donnez un nom au geste (page Apprendre)')
        return
    if name != raw_name:
        print('unistroke : nom de geste sans espace : « %s » devient « %s »' % (raw_name, name))
    t = {'name': name, 'raw': list(stroke['pts']), 'side': stroke.get('side', ''),
         'frame': stroke.get('frame', ''), 'mirror': stroke.get('mirror', None),
         'date': datetime.datetime.now().isoformat(timespec='seconds')}
    t['norm'] = _normalize(t['raw'], int(P_.Npoints.eval()), bool(P_.Rotate.eval()))
    if not t['norm']:
        print('unistroke : tracé trop court pour être appris')
        return
    S.setdefault('templates', []).append(t)
    S['templates'] = S['templates']
    count = _classes(S['templates'])[name]
    _save(scriptOp)
    print('unistroke : appris « %s » (%d exemples, %d modèles en tout)' % (name, count, len(S['templates'])))
    _send(scriptOp, [('/learned', [name, count])])
    _announce(scriptOp)
    _show(scriptOp, stroke.get('img'), 'learned', 'appris : %s (%d)' % (name, count))

def _recognize(scriptOp, stroke):
    P_, S = scriptOp.par, scriptOp.storage
    sd = 1 if stroke.get('side') == 'r' else 0
    n, rot = int(P_.Npoints.eval()), bool(P_.Rotate.eval())
    norm = _normalize(stroke['pts'], n, rot)
    if not norm:
        return
    msgs = []
    if P_.Sendvector.eval():
        msgs.append(('/vector', [sd] + [float(v) for p in norm for v in p]))
    tps = S.get('templates', [])
    act = _active(P_)
    if act is not None:
        tps = [t for t in tps if t['name'] in act]
    if P_.Strictframe.eval():
        ok = [t for t in tps if (not t.get('frame') or t['frame'] == stroke.get('frame'))
              and (t.get('mirror') is None or t['mirror'] == stroke.get('mirror'))]
        if len(ok) < len(tps) and not S.get('warned'):
            print('unistroke : %d modèles ignorés (autre repère ou miroir que draw_stroke)'
                  % (len(tps) - len(ok)))
            S['warned'] = True
        tps = ok
    top = _recognize_all(norm, tps, rot)
    flat = [float(v) for p in stroke['pts'] for v in p]
    if not top:
        msgs.append(('/result', [sd, 'none', 0.0, 0.0, 'none']))
        if P_.Sendstroke.eval():
            msgs.append(('/stroke', [sd, 'none', 0.0, len(stroke['pts'])] + flat))
        _send(scriptOp, msgs)
        _show(scriptOp, stroke.get('img'), 'unknown', 'aucun modèle')
        return
    best, score = top[0]
    margin = score - top[1][1] if len(top) > 1 else score
    name = best
    if P_.Reject.eval() > 0 and score < P_.Reject.eval():
        name = 'unknown'
    elif P_.Minmargin.eval() > 0 and margin < P_.Minmargin.eval():
        name = 'ambiguous'
    t = []
    for nm, sc in top[:3]:
        t += [nm, float(sc)]
    msgs.append(('/top', [sd] + t))
    msgs.append(('/result', [sd, name, float(score), float(margin), best]))
    if P_.Sendstroke.eval():
        msgs.append(('/stroke', [sd, name, float(score), len(stroke['pts'])] + flat))
    _send(scriptOp, msgs)
    S['last_result'] = {'name': name, 'best': best, 'score': score, 'margin': margin}
    if name == best:
        _show(scriptOp, stroke.get('img'), 'ok', '%s  %.2f' % (best, score))
    else:
        word = {'unknown': 'inconnu', 'ambiguous': 'ambigu'}[name]
        _show(scriptOp, stroke.get('img'), 'unknown', '%s  (%s %.2f)' % (word, best, score))

def _qlabel(scriptOp):
    # texte de la file : plus ancien tracé en attente et nom sous lequel il serait appris
    S = scriptOp.storage
    q = S.get('queue', []) if scriptOp.par.Learnmode.eval() == 'validate' else []
    txt = ('à valider 1/%d : %s %.2f   (nom : %s)' % (len(q), q[0]['best'], q[0]['score'],
                                                     scriptOp.par.Name.eval())) if q else ''
    if txt != scriptOp.storage.get('qlabel', ''):
        scriptOp.storage['qlabel'] = txt
        S['labelid'] = S.get('labelid', 0) + 1

def _queue_changed(scriptOp):
    # table, texte et OSC de la file d'attente
    S = scriptOp.storage
    q = S.get('queue', [])
    head = q[0] if q else None
    _qlabel(scriptOp)
    _set_ro(scriptOp, 'Queuecount', len(q))
    _send(scriptOp, [('/queue', [len(q), head['best'] if head else '', float(head['score']) if head else 0.0])])
    try:
        t = scriptOp.parent().op('unistroke_attente')
        if t is None:
            t = scriptOp.parent().create(tableDAT, 'unistroke_attente')
            t.nodeX, t.nodeY = scriptOp.nodeX, scriptOp.nodeY - 200
        t.clear()
        mode = scriptOp.par.Learnmode.eval()
        t.appendRow(['n', 'heure', 'main', 'points', 'meilleur', 'score'])
        if mode != 'validate':
            t.appendRow(['-', 'mode', mode, '(file affichée seulement en mode À valider)', '', ''])
        for i, e in enumerate(q):
            t.appendRow([i + 1, e['heure'], e['stroke'].get('side', ''), len(e['stroke'].get('pts', [])),
                         e['best'], '%.2f' % e['score']])
    except Exception as err:
        debug('unistroke : table de la file :', err)

def _enqueue(scriptOp, stroke):
    S, P_ = scriptOp.storage, scriptOp.par
    r = S.get('last_result') or {}
    q = S.setdefault('queue', [])
    q.append({'stroke': stroke, 'best': r.get('best', '-'), 'score': float(r.get('score', 0.0)),
              'heure': datetime.datetime.now().strftime('%H:%M:%S')})
    while len(q) > int(P_.Queuemax.eval()):
        q.pop(0)
    S['queue'] = q
    _queue_changed(scriptOp)

def _import(scriptOp):
    P_, S = scriptOp.par, scriptOp.storage
    path = _resolve(P_, P_.Importfile.eval())
    if not path:
        print('unistroke : fichier introuvable « %s » (nom d\'une pièce du dossier, d\'un geste du lexique, '
              'ou chemin complet)' % P_.Importfile.eval())
        return
    try:
        new = _read_templates(path)
    except Exception as e:
        print('unistroke : import impossible :', e)
        return
    cur = S.get('templates', [])
    if P_.Importmode.eval() == 'replace':
        cur, added = new, len(new)
    else:
        added = _merge(cur, new)
    S['templates'] = cur
    _rebuild(scriptOp)
    _save(scriptOp)
    nomark = sum(1 for t in new if not t.get('frame'))
    print('unistroke : %d modèles importés (%s) depuis %s ; %d modèles en tout'
          % (added, 'remplacement' if P_.Importmode.eval() == 'replace' else 'fusion', path, len(cur)))
    if nomark:
        print('unistroke : %d modèles importés sans repère ni miroir (Max) : ils sont toujours utilisés ; '
              'vérifier qu\'ils ont été dessinés avec le même miroir que maintenant' % nomark)
    _announce(scriptOp)

def _rename(scriptOp):
    P_, S = scriptOp.par, scriptOp.storage
    old, new = _clean(P_.Name.eval()), _clean(P_.Newname.eval())
    tp = S.get('templates', [])
    n = sum(1 for t in tp if t['name'] == old)
    if not n or not new or new == old:
        print('unistroke : renommer : « %s » absent de la pièce, ou nouveau nom vide' % old)
        return
    merged = new in _classes(tp)
    for t in tp:
        if t['name'] == old:
            t['name'] = new
    S['templates'] = tp
    _save(scriptOp)
    act = _names(P_.Active.eval())
    if old in act:                                           # garder le geste actif sous son nouveau nom
        P_.Active = ' '.join(dict.fromkeys(new if a == old else a for a in act))
    P_.Name = new
    print('unistroke : « %s » renommé « %s » (%d exemples)%s' % (old, new, n,
          ', réuni avec les exemples existants' if merged else ''))
    _announce(scriptOp)

def _export_lex(scriptOp):
    P_, S = scriptOp.par, scriptOp.storage
    name = _clean(P_.Name.eval())
    target = _clean(P_.Exportname.eval()) or name
    tp = [dict(t, name=target) for t in S.get('templates', []) if t['name'] == name]
    if not tp:
        print('unistroke : exporter : « %s » absent de la pièce' % name)
        return
    path = os.path.join(_lexdir(P_), target + '.json')
    if os.path.exists(path) and not P_.Exportreplace.eval():
        print('unistroke : « %s » existe déjà dans le lexique ; cocher « Remplacer dans le lexique »' % target)
        return
    _write_templates(path, tp, 'lexique')
    print('unistroke : « %s » exporté dans le lexique sous le nom « %s » (%d exemples) : %s'
          % (name, target, len(tp), path))
    _announce(scriptOp)

def _add_lex(scriptOp):
    P_, S = scriptOp.par, scriptOp.storage
    names = [_clean(n) for n in _names(P_.Addnames.eval())]
    if not names:
        print('unistroke : ajouter : écrire les noms des gestes dans « Gestes à ajouter »')
        return
    cur = S.get('templates', [])
    for n in names:
        path = os.path.join(_lexdir(P_), n + '.json')
        if not os.path.exists(path):
            print('unistroke : « %s » absent du lexique (%s)' % (n, _lexdir(P_)))
            continue
        try:
            added = _merge(cur, _read_templates(path))
        except Exception as e:
            print('unistroke : lexique « %s » illisible : %s' % (n, e))
            continue
        print('unistroke : « %s » ajouté depuis le lexique (%d exemples nouveaux)' % (n, added))
    S['templates'] = cur
    _rebuild(scriptOp)
    _save(scriptOp)
    _announce(scriptOp)

def _export_dataset(scriptOp):
    P_, S = scriptOp.par, scriptOp.storage
    n, rot, k = int(P_.Npoints.eval()), bool(P_.Rotate.eval()), int(P_.Augment.eval())
    data, labels = {}, {}
    for i, t in enumerate(S.get('templates', [])):
        for j in range(k + 1):
            pts = _normalize(t['raw'] if j == 0 else _augment(t['raw'], P_), n, rot)
            if not pts:
                continue
            key = 't%d_%d' % (i, j)
            data[key] = [round(v, 6) for p in pts for v in p]
            labels[key] = [t['name']]
    base = os.path.splitext(_path(P_))[0]
    os.makedirs(os.path.dirname(base), exist_ok=True)
    with open(base + '_dataset.json', 'w', encoding='utf-8') as f:
        json.dump({'cols': 2 * n, 'data': data}, f)
    with open(base + '_labels.json', 'w', encoding='utf-8') as f:
        json.dump({'cols': 1, 'data': labels}, f, ensure_ascii=False)
    print('unistroke : %d exemples exportés dans %s_dataset.json et _labels.json (%d valeurs)'
          % (len(data), base, 2 * n))

def onPulse(par):
    scriptOp = par.owner
    P_, S = scriptOp.par, scriptOp.storage
    name = par.name
    if name == 'Reload':
        _load(scriptOp)
    elif name == 'Printmodels':
        tp = S.get('templates', [])
        print('unistroke : fichier', _path(P_))
        for nm, c in sorted(_classes(tp).items()):
            print('   %-20s %3d exemples' % (nm, c))
        print('   %d modèles, %d classes ; N = %d, rotation %s, rejet %.2f, écart %.2f'
              % (len(tp), len(_classes(tp)), P_.Npoints.eval(), 'oui' if P_.Rotate.eval() else 'non',
                 P_.Reject.eval(), P_.Minmargin.eval()))
    elif name == 'Learn':
        _learn(scriptOp, S.get('last_stroke'))
    elif name in ('Accept', 'Refuse', 'Acceptall', 'Clearqueue'):
        q = S.get('queue', [])
        if not q:
            print("unistroke : la file d'attente est vide")
            return
        if name == 'Accept':
            _learn(scriptOp, q.pop(0)['stroke'])
        elif name == 'Refuse':
            e = q.pop(0)
            print('unistroke : tracé refusé (%s %.2f), %d encore en attente' % (e['best'], e['score'], len(q)))
        elif name == 'Acceptall':
            while q:
                _learn(scriptOp, q.pop(0)['stroke'])
        else:
            print("unistroke : file d'attente vidée (%d tracés)" % len(q))
            q = []
        S['queue'] = q
        _queue_changed(scriptOp)
    elif name == 'Undo':
        tp = S.get('templates', [])
        if not tp:
            print('unistroke : aucun modèle à retirer')
            return
        t = tp.pop()
        S['templates'] = tp
        _save(scriptOp)
        print('unistroke : retiré le dernier modèle « %s » (%d restants de ce nom)'
              % (t['name'], _classes(tp).get(t['name'], 0)))
        _announce(scriptOp)
    elif name == 'Save':
        _save(scriptOp)
        print('unistroke : %d modèles enregistrés dans %s' % (len(S.get('templates', [])), _path(P_)))
    elif name == 'Saveasgo':
        new = '_'.join(P_.Saveas.eval().split())
        if new.endswith('.json'):
            new = new[:-5]
        if not new:
            print('unistroke : enregistrer sous : écrire le nom de la nouvelle pièce')
            return
        path = os.path.join(_folder(P_), new + '.json')
        if os.path.exists(path) and not P_.Saveasreplace.eval():
            print('unistroke : la pièce « %s » existe déjà ; cocher « Remplacer si la pièce existe »' % new)
            return
        _write_templates(path, S.get('templates', []), new)
        old = P_.Piece.eval()
        S['loaded'] = path                                   # la pièce change sans recharger le fichier
        P_.Piece = new
        P_.Saveasreplace = False
        print('unistroke : « %s » enregistrée sous « %s » (%d modèles) ; pièce en cours : %s'
              % (old, new, len(S.get('templates', [])), new))
        _announce(scriptOp)
    elif name == 'Rename':
        _rename(scriptOp)
    elif name == 'Exportlex':
        _export_lex(scriptOp)
    elif name == 'Addlex':
        _add_lex(scriptOp)
    elif name == 'Forget':
        nm = _clean(P_.Name.eval())
        tp = S.get('templates', [])
        keep = [t for t in tp if t['name'] != nm]
        S['templates'] = keep
        _save(scriptOp)
        print('unistroke : oublié « %s » (%d modèles retirés)' % (nm, len(tp) - len(keep)))
        _announce(scriptOp)
    elif name == 'Clear':
        if not P_.Allowclear.eval():
            print('unistroke : cocher d\'abord « Autoriser Tout effacer » (page Apprendre)')
            return
        S['templates'] = []
        _save(scriptOp)
        P_.Allowclear = False
        print('unistroke : tous les modèles effacés (fichier', _path(P_), ')')
        _announce(scriptOp)
    elif name == 'Import':
        _import(scriptOp)
    elif name == 'Exportds':
        _export_dataset(scriptOp)
    elif name == 'Printnames':
        a = P_.Addr.eval()
        print(a + '/result côté nom score écart meilleur   (nom : meilleur, unknown, ambiguous, none)')
        print(a + '/top côté nom1 score1 nom2 score2 nom3 score3')
        print(a + '/vector côté x1 y1 ... (2 x N valeurs, si activé)')
        print(a + '/learned nom nombre_d_exemples')
        print(a + '/models nombre_de_modèles nombre_de_classes')
        print(a + '/queue taille meilleur score')
        print(a + '/stroke côté nom score n x1 y1 ... xn yn   (repère du tracé, si activé)')
        print(a + '/known noms…   ' + a + '/active noms… (vide = tous)   ' + a + '/lexicon noms…')
    return

# ---------- calcul ----------

def onCook(scriptOp):
    scriptOp.clear()
    P_, S = scriptOp.par, scriptOp.storage

    if S.get('loaded') != _path(P_):                      # premier calcul ou autre pièce
        _load(scriptOp, quiet=False)
    if S.get('normkey') != (int(P_.Npoints.eval()), bool(P_.Rotate.eval())):
        _rebuild(scriptOp)
    if S.get('lastactive') != P_.Active.eval():              # gestes actifs changés (panneau ou Max)
        S['lastactive'] = P_.Active.eval()
        _announce(scriptOp)

    draw = P_.Drawop.eval()
    want = ('l', 'r') if P_.Side.eval() == 'both' else (P_.Side.eval(),)
    live = None
    if draw is not None:
        try:
            draw['strokes']                                  # dépendance : recalcul avec draw_stroke
        except Exception:
            pass
        D = draw.storage
        last = D.get('last')
        if last and last.get('id') != S.get('seen_id'):
            S['seen_id'] = last.get('id')
            if last.get('side') in want:
                S['last_stroke'] = last
                _recognize(scriptOp, last)
                mode = P_.Learnmode.eval()
                if mode == 'auto':
                    _learn(scriptOp, last)
                elif mode == 'validate':
                    if not S.get('templates'):
                        S['last_result'] = {'best': '-', 'score': 0.0}
                    _enqueue(scriptOp, last)
        cancel = D.get('cancel')
        if cancel and cancel.get('id') != S.get('seen_cancel'):
            S['seen_cancel'] = cancel.get('id')
            if cancel.get('side') in want:
                _show(scriptOp, cancel.get('img'), 'cancel', 'annulé (%s)' % cancel.get('reason', ''))
        st = D.get('st') or {}
        for sd in want:
            s = st.get(sd) or {}
            if s.get('drawing'):
                live = [(p[1], p[2]) for p in s.get('img', [])]
                break

    # points à afficher : tracé en cours, sinon dernier tracé pendant la durée d'affichage
    show = S.get('show') or {}
    if live is not None:
        pts, state = live, STATES['drawing']
    elif show and absTime.seconds - show.get('t', -1e9) <= P_.Holdtime.eval():
        pts, state = show.get('img', []), show.get('state', 0)
    else:
        pts, state = [], STATES['none']
        if scriptOp.storage.get('label', '') and show:
            scriptOp.storage['label'] = ''
            S['labelid'] = S.get('labelid', 0) + 1
    if S.get('lastmode') != P_.Learnmode.eval():             # mode changé : table et texte à jour
        S['lastmode'] = P_.Learnmode.eval()
        _queue_changed(scriptOp)
    qall = S.get('queue', [])
    _set_ro(scriptOp, 'Queuecount', len(qall))
    q = qall if P_.Learnmode.eval() == 'validate' else []    # affichage seulement en mode À valider
    _qlabel(scriptOp)                                        # (nom changé, mode changé, file vide)
    qpts = list(q[0]['stroke'].get('img') or []) if q else []
    n = max(1, len(pts), len(qpts))
    scriptOp.numSamples = n
    for names, src in ((('tx', 'ty'), pts), (('qx', 'qy'), qpts)):
        cx, cy = scriptOp.appendChan(names[0]), scriptOp.appendChan(names[1])
        for i in range(n):                                   # complété avec le dernier point
            p = src[min(i, len(src) - 1)] if src else (0.0, 0.0)
            cx[i], cy[i] = p[0], p[1]
    r = S.get('last_result') or {}
    tp = S.get('templates', [])
    for nm, v in (('state', state), ('score', r.get('score', 0.0)), ('margin', r.get('margin', 0.0)),
                  ('models', len(tp)), ('labelid', S.get('labelid', 0)), ('qn', len(qall))):
        c = scriptOp.appendChan(nm)
        for i in range(scriptOp.numSamples):
            c[i] = float(v)
    return
