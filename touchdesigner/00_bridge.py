# bridge (pont des paramètres TD <-> Max)
# Type : Script CHOP — coller dans son DAT de callbacks, puis Setup Parameters.
# Rôle : expose à Max les paramètres personnalisés des scripts (et quelques paramètres natifs),
#   reçoit les réglages venus de Max et les applique, renvoie à Max ce qui change dans TD.
#   Rien à câbler : le pont trouve les scripts, crée ses tables et ses OSC DAT s'ils manquent,
#   et se déclare lui-même comme callbacks de son OSC In DAT.
#
# Tables (créées à côté du pont au premier lancement) :
#   bridge_alias : operateur | alias | statut — tous les Script CHOP/DAT trouvés ;
#     seuls ceux qui ont un alias sont exposés (les autres sont « à décider »).
#   bridge_extra : operateur | parametres | alias — paramètres natifs à exposer,
#     noms séparés par des espaces, motifs acceptés (H*conf).
#     Bouton « Lister les paramètres » pour trouver les noms d'un opérateur.
#
# Ports : Max -> TD 10305 (OSC In DAT bridge_oscin), TD -> Max 10306 (OSC Out DAT bridge_oscout).
#
# Messages reçus de Max :
#   /td/describe                          envoie le schéma complet
#   /td/set <alias> <param> <valeur…>     règle un paramètre (menu : nom ou index)
#   /td/pulse <alias> <param>             appuie sur un bouton
#   /td/recall <alias> <param> <val> <param> <val> …   plusieurs valeurs d'un script
#   /td/get <alias> <param>               renvoie /td/value
#   /td/dump                              renvoie toutes les valeurs
#   /td/ping                              signe de vie de Max (aucune réponse)
#   /td/check <alias> <param> <val> …     contrôle après un rappel de preset : applique les valeurs
#                                         qui diffèrent (un /td/set perdu) et répond /td/checked
# Messages envoyés à Max :
#   /td/hello <version>
#   /td/ping <empreinte> <nb scripts> <version>        toutes les 2 s
#   /td/schema/begin <empreinte> <nb scripts> <nb params> <version>
#   /td/schema/script <alias> <opérateur> <nb params> <bypass 0/1>
#   /td/schema/par <alias> <param> <style> <page> <libellé> <défaut> <valeur>
#                  <min> <max> <clampmin> <clampmax> <drapeaux> <n> <noms…> <libellés…>
#       drapeaux : p = entre dans les presets, l = verrouillé d'office, r = lecture seule, - = aucun
#       (aucune chaîne vide n'est envoyée : « - » pour les boutons et les drapeaux vides)
#   /td/schema/end <empreinte> <nb scripts> <nb params>   (envoyé par paquets de 12 messages par image)
#   /td/value <alias> <param> <valeur>    une valeur a changé dans TD (ou correction après un set)
#   /td/state <alias> bypass <0/1>
#   /td/checked <alias> <nb rattrapées> <nb contrôlées>
#   /td/error <code> <détail…>
#   Les noms de paramètres sont envoyés en minuscules ; ils sont acceptés sans tenir compte des majuscules.
#
# Modes : perform (silencieux, erreurs une seule fois), journal (tout s'imprime),
#   simulation (tout s'imprime, rien n'est appliqué aux scripts).
# Garder le pont actif : viewer allumé, ou un CHOP Execute vide qui le surveille (comme les autres scripts).
# Version 0.1.7 du 01.12.2026, 23 h 05.

import json
import fnmatch
import difflib
import zlib
import os

VERSION = '0.1.7'

DEFAULT_ALIASES = {
    'script_pose_en_coord_image': 'pose_img',
    'script_coordonnees_locales_dyn_and_features': 'body_feat_local',
    'script_body3d_features': 'body3d',
    'script_head_yaw_pitch_roll': 'head_ypr',
    'script_hands_status_with_pinky_dist': 'hands_status',
    'script_hands_points_and_features': 'hands_feat',
    'baguette_stroke': 'baguette_stroke',
    'script_draw_stroke': 'draw_stroke',
    'script_virtual_imu': 'vimu',
    'script_detecte_farppe_main_droite': 'frappesv1_d',
    'script_detecte_frappe_main_gauche': 'frappesv1_g',
    'script_body_still': 'body_still',
}
DEFAULT_EXTRA = [['MediaPipe', 'Hdetectconf Hpresconf Htrackconf Pdetectconf Ppresconf Ptrackconf', 'mediapipe']]

SCRIPT_TYPES = ('scriptCHOP', 'scriptDAT', 'scriptSOP', 'scriptTOP')
KEEP_STYLES = ('Float', 'Int', 'Toggle', 'Menu', 'StrMenu', 'Str', 'Pulse', 'Momentary',
               'XY', 'XYZ', 'XYZW', 'UV', 'UVW', 'WH', 'RGB', 'RGBA')
TEMPLATE_PARS = ('Valuea', 'Valueb')          # paramètres d'exemple de TouchDesigner
LOCK_DEFAULT = ('Mirrorx', 'Swapsides', 'Byside')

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
    return p

def _menu(page, name, label, names, labels, default):
    p = page.appendMenu(name, label=label)[0]
    p.menuNames = names
    p.menuLabels = labels
    p.default = default
    p.val = default

def onSetupParameters(scriptOp):
    scriptOp.destroyCustomPars()

    page = scriptOp.appendCustomPage('Pont')
    _menu(page, 'Mode', 'Mode', ['perform', 'journal', 'simulation'],
          ['Perform (silencieux)', 'Journal (tout imprimer)', 'Simulation (ne rien appliquer)'],
          'simulation')
    _toggle(page, 'Simsend', 'En simulation, envoyer quand même vers Max', True)
    p = page.appendCOMP('Root', label='COMP à explorer')[0]
    p.default = '/project1'
    p.val = '/project1'
    _int(page, 'Depth', 'Profondeur de recherche', 1, 1, 5)
    p = page.appendDAT('Aliastable', label='Table des alias')[0]
    p.default = 'bridge_alias'
    p.val = 'bridge_alias'
    p = page.appendDAT('Extratable', label='Table des paramètres natifs')[0]
    p.default = 'bridge_extra'
    p.val = 'bridge_extra'
    page.appendPulse('Createops', label='Créer / compléter tables et OSC DAT')
    page.appendPulse('Publish', label='Publier le schéma vers Max')
    page.appendPulse('Status', label="Afficher l'état")
    _str(page, 'Jsonpath', 'Fichier JSON du schéma (vide = dossier du projet)', '')
    page.appendPulse('Writejson', label='Écrire le schéma JSON')
    _str(page, 'Inspect', 'Opérateur à inspecter', 'MediaPipe')
    page.appendPulse('Inspectgo', label='Lister les paramètres de cet opérateur')
    p = _str(page, 'Version', 'Version du pont', VERSION)
    p.readOnly = True

    page = scriptOp.appendCustomPage('OSC')
    p = page.appendDAT('Oscin', label='OSC In DAT (de Max)')[0]
    p.default = 'bridge_oscin'
    p.val = 'bridge_oscin'
    p = page.appendDAT('Oscout', label='OSC Out DAT (vers Max)')[0]
    p.default = 'bridge_oscout'
    p.val = 'bridge_oscout'
    _int(page, 'Inport', 'Port de réception (Max -> TD)', 10305, 1024, 65535)
    _int(page, 'Outport', "Port d'envoi (TD -> Max)", 10306, 1024, 65535)
    _str(page, 'Outhost', 'Adresse de Max', '127.0.0.1')
    _float(page, 'Pinginterval', 'Intervalle du ping (s)', 2.0, 0.5, 10.0)
    _float(page, 'Pollinterval', 'Surveillance des valeurs (s)', 0.1, 0.03, 1.0)
    _float(page, 'Timeout', 'Max absent après (s)', 5.0, 1.0, 30.0)
    return

# ---------- état ----------

def _S(c):
    S = c.storage.get('br')
    if S is None:
        S = {}
        c.storage['br'] = S
    for k, v in (('entries', {}), ('order', []), ('cache', {}), ('hash', ''),
                 ('rx', 0), ('tx', 0), ('t_rx', -1e9), ('seen', set()), ('nerr', 0),
                 ('token', 0), ('t_tick', -1e9), ('t_ping', -1e9), ('bypass', {}),
                 ('nparams', 0)):
        if k not in S:
            S[k] = v
    # la mémoire de l'opérateur est sauvegardée avec le .toe, mais absTime repart de zéro à chaque lancement
    # de TouchDesigner : une heure enregistrée « dans le futur » vient d'une session précédente, on l'oublie
    now = absTime.seconds
    if S['t_tick'] > now + 1 or S['t_ping'] > now + 1 or S['t_rx'] > now + 1:
        S['t_tick'] = S['t_ping'] = S['t_rx'] = -1e9
        S['queue'] = []
        S['creating'] = False
    return S

def _bridge_from(dat):
    path = dat.fetch('bridge', '', search=False) if dat is not None else ''
    c = op(path) if path else None
    if c is None:
        c = me.dock
    return c

def _mode(c):
    return c.par.Mode.eval()

def _log(c, msg):
    if _mode(c) != 'perform':
        print('bridge :', msg)

def _err(c, code, detail, send=True, once=False):
    S = _S(c)
    key = code + ' ' + detail
    if once and key in S['seen']:
        return
    S['nerr'] += 1
    if (_mode(c) != 'perform' and not once) or key not in S['seen']:
        print('bridge : ERREUR', code, detail)
        S['seen'].add(key)
    if send:
        _send(c, '/td/error', [code, detail], quiet=True)

def _out(c):
    return c.par.Oscout.eval()

def _send(c, addr, args, quiet=False):
    S = _S(c)
    args = [_osc(a) for a in args]
    if _mode(c) == 'simulation':
        if not quiet:
            print('bridge : ->', addr, ' '.join(str(a) for a in args))
        if not c.par.Simsend.eval():
            return
    elif _mode(c) == 'journal' and not quiet:
        print('bridge : ->', addr, ' '.join(str(a) for a in args))
    o = _out(c)
    if o is None:
        return
    try:
        o.sendOSC(addr, args)
        S['tx'] += 1
    except Exception as ex:
        print('bridge : envoi impossible', addr, ex)

def _osc(v):
    if isinstance(v, bool):
        return int(v)
    if isinstance(v, (int, float, str)):
        return v
    return str(v)

# ---------- tables et OSC DAT ----------

def _place(c, o, dx, dy):
    try:
        o.nodeX = c.nodeX + dx
        o.nodeY = c.nodeY + dy
    except Exception:
        pass

def _ensure_ops(c):
    par = c.parent()
    # table des alias
    t = c.par.Aliastable.eval()
    if t is None:
        name = c.par.Aliastable.val or 'bridge_alias'
        t = par.op(name) or par.create(tableDAT, name)
        t.clear()
        t.appendRow(['operateur', 'alias', 'statut'])
        _place(c, t, 0, -150)
        c.par.Aliastable = t.name
        print('bridge : table créée', t.path)
    # table des paramètres natifs
    x = c.par.Extratable.eval()
    if x is None:
        name = c.par.Extratable.val or 'bridge_extra'
        x = par.op(name) or par.create(tableDAT, name)
        x.clear()
        x.appendRow(['operateur', 'parametres', 'alias'])
        for row in DEFAULT_EXTRA:
            x.appendRow(row)
        _place(c, x, 0, -300)
        c.par.Extratable = x.name
        print('bridge : table créée', x.path)
    # OSC In
    i = c.par.Oscin.eval()
    if i is None:
        name = c.par.Oscin.val or 'bridge_oscin'
        i = par.op(name) or par.create(oscinDAT, name)
        _place(c, i, -200, 0)
        c.par.Oscin = i.name
        print('bridge : OSC In créé', i.path)
    # OSC Out
    o = c.par.Oscout.eval()
    if o is None:
        name = c.par.Oscout.val or 'bridge_oscout'
        o = par.op(name) or par.create(oscoutDAT, name)
        _place(c, o, 200, 0)
        c.par.Oscout = o.name
        print('bridge : OSC Out créé', o.path)
    _sync_osc(c)
    _scan(c, write_table=True)

def _setpar(o, name, value):
    try:
        p = getattr(o.par, name)
        if p.eval() != value:
            p.val = value
    except Exception:
        pass

def _sync_osc(c):
    i = c.par.Oscin.eval()
    if i is not None:
        _setpar(i, 'port', int(c.par.Inport.eval()))
        _setpar(i, 'active', True)
        _setpar(i, 'maxlines', 20)
        _setpar(i, 'clamp', True)
        cb = c.par.callbacks.eval()
        if cb is not None and i.par.callbacks.eval() != cb:
            i.par.callbacks = cb
        if i.fetch('bridge', '', search=False) != c.path:
            i.store('bridge', c.path)
    o = c.par.Oscout.eval()
    if o is not None:
        _setpar(o, 'port', int(c.par.Outport.eval()))
        _setpar(o, 'netaddress', c.par.Outhost.eval())
        _setpar(o, 'active', True)

# ---------- découverte ----------

def _relname(root, o):
    if root is not None and o.path.startswith(root.path + '/'):
        return o.path[len(root.path) + 1:]
    return o.path

def _find(root, name):
    if not name:
        return None
    if root is not None:
        o = root.op(name)
        if o is not None:
            return o
    return op(name)

def _pars_of(o, patterns=None):
    # paramètres exposables d'un opérateur, dans l'ordre des pages
    res = []
    if patterns is None:
        for page in o.customPages:
            for p in page.pars:
                if p.style in KEEP_STYLES and p.name not in TEMPLATE_PARS:
                    res.append(p)
    else:
        pats = [s.lower() for s in patterns]
        for p in o.pars():
            if p.style in KEEP_STYLES and any(fnmatch.fnmatch(p.name.lower(), s) for s in pats):
                res.append(p)
    return res

def _flags(p):
    f = ''
    pulse = p.isPulse or p.isMomentary
    osc_str = p.style == 'Str' and p.page is not None and p.page.name.lower() == 'osc'
    if not pulse and not osc_str:
        f += 'p'
    if osc_str or p.name in LOCK_DEFAULT:
        f += 'l'
    if p.readOnly:
        f += 'r'
    return f

def _scan(c, write_table=False):
    # reconstruit la liste des scripts exposés ; met à jour la table si demandé
    S = _S(c)
    root = c.par.Root.eval()
    t = c.par.Aliastable.eval()
    x = c.par.Extratable.eval()
    found = []
    if root is not None:
        for o in root.findChildren(maxDepth=int(c.par.Depth.eval())):
            if o.OPType in SCRIPT_TYPES and o.path != c.path and '/archives' not in o.path:
                found.append(o)
    # lecture de la table
    rows = {}
    if t is not None:
        for r in range(1, t.numRows):
            rows[t[r, 0].val] = r
        if write_table:
            for o in found:
                n = _relname(root, o)
                if n not in rows:
                    t.appendRow([n, DEFAULT_ALIASES.get(o.name, ''), ''])
                    rows[n] = t.numRows - 1
    entries, order, struct = {}, [], []

    def add(alias, o, pars, kind):
        if alias in entries:
            _err(c, 'alias_double', alias, send=False, once=True)
            return
        entries[alias] = {'op': o.path, 'kind': kind,
                          'pars': {p.name.lower(): p.name for p in pars}}
        order.append(alias)
        struct.append([alias, o.path, [[p.name, p.style, p.page.name if p.page else '', p.label,
                                         p.normMin if p.style not in ('Str', 'Menu', 'StrMenu', 'Toggle') else 0,
                                         p.normMax if p.style not in ('Str', 'Menu', 'StrMenu', 'Toggle') else 0,
                                         list(p.menuNames) if p.style in ('Menu', 'StrMenu') else []]
                                        for p in pars]])

    if t is not None:
        for r in range(1, t.numRows):
            n = t[r, 0].val
            alias = t[r, 1].val.strip() if t.numCols > 1 else ''
            o = _find(root, n)
            if o is None:
                statut = 'introuvable'
            elif not alias:
                statut = 'à décider'
            else:
                pars = _pars_of(o)
                add(alias, o, pars, 'script')
                statut = 'exposé (%d)' % len(pars) if pars else 'exposé, sans paramètres'
            if write_table and t.numCols > 2 and t[r, 2].val != statut:
                t[r, 2] = statut
    if x is not None:
        for r in range(1, x.numRows):
            o = _find(root, x[r, 0].val)
            alias = x[r, 2].val.strip() if x.numCols > 2 else ''
            if o is None or not alias:
                continue
            pars = _pars_of(o, x[r, 1].val.split())
            if not pars:
                _err(c, 'aucun_parametre', x[r, 0].val + ' ' + x[r, 1].val, send=False, once=True)
            add(alias, o, pars, 'extra')
    S['entries'] = entries
    S['order'] = order
    S['nparams'] = sum(len(e['pars']) for e in entries.values())
    txt = json.dumps(struct, ensure_ascii=False, default=str)
    S['hash'] = '%08x' % (zlib.crc32(txt.encode('utf-8')) & 0xffffffff)
    return S

# ---------- valeurs ----------

def _par(c, alias, name):
    S = _S(c)
    e = S['entries'].get(alias)
    if e is None:
        return None, None
    pname = e['pars'].get(str(name).lower())
    o = op(e['op'])
    if pname is None or o is None:
        return e, None
    return e, getattr(o.par, pname, None)

def _val(p):
    v = p.eval()
    if p.style == 'Toggle':
        return int(bool(v))
    if p.style in ('Menu', 'StrMenu', 'Str'):
        return str(v)
    if p.style == 'Int':
        return int(v)
    if isinstance(v, (int, float)):
        return float(v)
    return str(v)

def _same(a, b):
    if isinstance(a, float) and isinstance(b, (int, float)):
        return abs(a - b) <= 1e-6 * max(1.0, abs(a))
    return a == b

def _convert(p, vals):
    st = p.style
    if st == 'Toggle':
        v = vals[0]
        if isinstance(v, str):
            return v.lower() in ('1', 'on', 'true', 'oui')
        return float(v) >= 0.5
    if st == 'Int':
        return int(round(float(vals[0])))
    if st in ('Menu', 'StrMenu'):
        v = vals[0]
        names = list(p.menuNames)
        if isinstance(v, str):
            if v in names or st == 'StrMenu':
                return v
            labels = list(p.menuLabels)
            if v in labels:
                return names[labels.index(v)]
            low = [n.lower() for n in names]
            if v.lower() in low:
                return names[low.index(v.lower())]
            raise ValueError('choix inconnu « %s » (%s)' % (v, ' '.join(names)))
        i = int(v)
        if 0 <= i < len(names):
            return names[i]
        raise ValueError('index de menu hors limites : %d' % i)
    if st == 'Str':
        return ' '.join(str(v) for v in vals)
    return float(vals[0])

def _suggest(c, alias, name):
    S = _S(c)
    e = S['entries'].get(alias)
    if e is None:
        m = difflib.get_close_matches(alias, S['order'], 1)
    else:
        m = difflib.get_close_matches(str(name).lower(), list(e['pars']), 1)
    return (' ; voulais-tu %s ?' % m[0]) if m else ''

def _apply(c, alias, name, vals, pulse=False):
    S = _S(c)
    e, p = _par(c, alias, name)
    if e is None:
        _err(c, 'script_inconnu', alias + _suggest(c, alias, name))
        return
    if p is None:
        _err(c, 'param_inconnu', '%s/%s%s' % (alias, name, _suggest(c, alias, name)))
        return
    key = alias + '/' + p.name.lower()
    if p.isPulse or p.isMomentary or pulse:
        if not (p.isPulse or p.isMomentary):
            _err(c, 'pas_un_bouton', key)
            return
        if _mode(c) == 'simulation':
            print('bridge : simulation, bouton', key)
            return
        _log(c, 'bouton ' + key)
        p.pulse()
        return
    if p.readOnly:
        _err(c, 'lecture_seule', key)
        return
    if not vals:
        _err(c, 'valeur_manquante', key)
        return
    try:
        v = _convert(p, vals)
    except Exception as ex:
        _err(c, 'valeur_refusee', '%s %s (%s)' % (key, ' '.join(str(a) for a in vals), ex))
        return
    if _mode(c) == 'simulation':
        print('bridge : simulation,', key, '<-', v, '(actuel :', _val(p), ')')
        return
    try:
        p.val = v
    except Exception as ex:
        _err(c, 'valeur_refusee', '%s %s (%s)' % (key, v, ex))
    actual = _val(p)
    S['cache'][key] = actual
    _log(c, '%s <- %s' % (key, actual))
    want = int(v) if isinstance(v, bool) else v
    if not _same(actual, want):
        _send(c, '/td/value', [alias, p.name.lower(), actual])

def _poll(c):
    # renvoie à Max ce qui a changé dans TD (pas d'écho : le cache est déjà à jour après un set)
    S = _S(c)
    cache = S['cache']
    for alias in S['order']:
        e = S['entries'][alias]
        o = op(e['op'])
        if o is None:
            continue
        b = int(bool(getattr(o, 'bypass', False)))
        if S['bypass'].get(alias) != b:
            if alias in S['bypass']:
                _send(c, '/td/state', [alias, 'bypass', b])
            S['bypass'][alias] = b
        for lname, pname in e['pars'].items():
            p = getattr(o.par, pname, None)
            if p is None or p.isPulse or p.isMomentary:
                continue
            key = alias + '/' + lname
            v = _val(p)
            if key not in cache:
                cache[key] = v
            elif not _same(cache[key], v):
                cache[key] = v
                _send(c, '/td/value', [alias, lname, v])

CHUNK = 12    # messages du schéma envoyés par image (l'envoi d'un seul coup saturait l'UDP)

def _publish(c):
    S = _scan(c, write_table=True)
    q = []
    q.append(('/td/schema/begin', [S['hash'], len(S['order']), S['nparams'], VERSION]))
    for alias in S['order']:
        e = S['entries'][alias]
        o = op(e['op'])
        if o is None:
            continue
        q.append(('/td/schema/script', [alias, _relname(c.par.Root.eval(), o), len(e['pars']),
                                        int(bool(getattr(o, 'bypass', False)))]))
        for lname, pname in e['pars'].items():
            p = getattr(o.par, pname)
            num = p.style not in ('Str', 'Menu', 'StrMenu', 'Toggle', 'Pulse', 'Momentary')
            names = list(p.menuNames) if p.style in ('Menu', 'StrMenu') else []
            labels = list(p.menuLabels) if names else []
            pulse = p.isPulse or p.isMomentary
            dflt = '-' if pulse else p.default
            if p.style == 'Toggle':
                dflt = int(bool(dflt))
            if dflt is None or dflt == '':
                dflt = '-'
            val = '-' if pulse else _val(p)
            if not pulse:
                S['cache'][alias + '/' + lname] = val
            q.append(('/td/schema/par', [alias, lname, p.style, p.page.name if p.page else '', p.label,
                                         dflt if dflt is not None else '', val,
                                         float(p.normMin) if num else 0.0,
                                         float(p.normMax) if num else 0.0,
                                         int(bool(p.clampMin)) if num else 0,
                                         int(bool(p.clampMax)) if num else 0,
                                         _flags(p) or '-', len(names)] + names + labels))
    q.append(('/td/schema/end', [S['hash'], len(S['order']), S['nparams']]))
    S['queue'] = q           # une nouvelle demande remplace un envoi en cours
    _log(c, 'schéma : %d scripts, %d paramètres, empreinte %s, envoi en %d messages (%d par image)'
         % (len(S['order']), S['nparams'], S['hash'], len(q), CHUNK))
    _drain(c.path)

def _drain(path):
    c = op(path)
    if c is None:
        return
    S = _S(c)
    q = S.get('queue') or []
    n = 0
    while q and n < CHUNK:
        addr, args = q.pop(0)
        _send(c, addr, args, quiet=True)
        n += 1
    S['queue'] = q
    cb = c.par.callbacks.eval()
    if q and cb is not None:
        _later('op(args[0]).module._drain(args[1])', cb.path, path, frames=1)
    elif not q:
        _log(c, 'schéma envoyé')

def _check(c, alias, rest):
    # contrôle après un rappel : chaque valeur attendue est comparée à la vraie ; un écart est corrigé
    fixed = checked = 0
    for k in range(0, len(rest) - 1, 2):
        e, p = _par(c, alias, str(rest[k]))
        if p is None or p.isPulse or p.isMomentary or p.readOnly:
            continue
        checked += 1
        try:
            want = _convert(p, [rest[k + 1]])
        except Exception:
            continue
        want = int(want) if isinstance(want, bool) else want
        if _same(_val(p), want):
            continue
        fixed += 1
        if _mode(c) == 'simulation':
            print('bridge : simulation, contrôle', alias + '/' + p.name.lower(), 'rattraperait', want)
            continue
        try:
            p.val = want
        except Exception as ex:
            _err(c, 'valeur_refusee', '%s/%s %s (%s)' % (alias, p.name.lower(), want, ex))
        S = _S(c)
        S['cache'][alias + '/' + p.name.lower()] = _val(p)
    if fixed:
        _log(c, 'contrôle %s : %d valeur(s) rattrapée(s) sur %d' % (alias, fixed, checked))
    _send(c, '/td/checked', [alias, fixed, checked], quiet=True)

def _dump(c):
    S = _S(c)
    for alias in S['order']:
        e = S['entries'][alias]
        o = op(e['op'])
        if o is None:
            continue
        for lname, pname in e['pars'].items():
            p = getattr(o.par, pname, None)
            if p is not None and not (p.isPulse or p.isMomentary):
                _send(c, '/td/value', [alias, lname, _val(p)])

# ---------- réception ----------

def onReceiveOSC(dat, rowIndex, message, byteData, timeStamp, address, args, peer):
    c = _bridge_from(dat)
    if c is None:
        return
    S = _S(c)
    S['rx'] += 1
    S['t_rx'] = absTime.seconds
    # les float OSC sont en 32 bits : 0.4 arrive en 0.4000000059604645 ; on garde 7 chiffres significatifs
    args = [float('%.7g' % a) if isinstance(a, float) else a for a in args]
    if address != '/td/ping' and _mode(c) != 'perform':
        print('bridge : <-', address, ' '.join(str(a) for a in args))
    try:
        if address == '/td/describe':
            _publish(c)
        elif address == '/td/set':
            if len(args) < 2:
                _err(c, 'message_incomplet', address)
            else:
                _apply(c, str(args[0]), str(args[1]), args[2:])
        elif address == '/td/pulse':
            if len(args) < 2:
                _err(c, 'message_incomplet', address)
            else:
                _apply(c, str(args[0]), str(args[1]), [], pulse=True)
        elif address == '/td/recall':
            if len(args) < 3:
                _err(c, 'message_incomplet', address)
            else:
                alias = str(args[0])
                rest = args[1:]
                for k in range(0, len(rest) - 1, 2):
                    _apply(c, alias, str(rest[k]), [rest[k + 1]])
        elif address == '/td/get':
            e, p = _par(c, str(args[0]) if args else '', str(args[1]) if len(args) > 1 else '')
            if p is None:
                _err(c, 'param_inconnu', ' '.join(str(a) for a in args))
            else:
                _send(c, '/td/value', [str(args[0]), p.name.lower(), _val(p)])
        elif address == '/td/dump':
            _dump(c)
        elif address == '/td/check':
            _check(c, str(args[0]) if args else '', args[1:])
        elif address == '/td/ping':
            pass
        else:
            _err(c, 'message_inconnu', address)
    except Exception as ex:
        _err(c, 'exception', '%s %s' % (address, ex))
    _ensure_loop(c)
    return

# ---------- boucle périodique (indépendante de la cuisson) ----------

def _later(script, *args, frames=1):
    # délai compté en images et rattaché à TDResources (qui tourne toujours) : un délai en millisecondes
    # suit la timeline du composant et n'expire jamais si elle est en pause
    try:
        ref = op.TDResources
    except Exception:
        ref = None
    if ref is not None:
        run(script, *args, delayFrames=max(1, int(frames)), delayRef=ref)
    else:
        run(script, *args, delayFrames=max(1, int(frames)))

def _frames(seconds):
    try:
        rate = float(project.cookRate)
    except Exception:
        rate = 60.0
    return max(1, int(round(seconds * rate)))

def _ensure_loop(c):
    S = _S(c)
    now = absTime.seconds
    if now - S['t_tick'] > 3 * float(c.par.Pollinterval.eval()) + 1.0:
        S['token'] = S['token'] + 1
        S['t_tick'] = now
        cb = c.par.callbacks.eval()
        if cb is not None:
            _later('op(args[0]).module._tick(args[1], args[2])', cb.path, c.path, S['token'], frames=2)
            _send(c, '/td/hello', [VERSION], quiet=True)

def _tick(path, token):
    c = op(path)
    if c is None:
        return
    S = _S(c)
    if S.get('token') != token:
        return
    now = absTime.seconds
    S['t_tick'] = now
    try:
        _poll(c)
        if now - S['t_ping'] >= float(c.par.Pinginterval.eval()):
            S['t_ping'] = now
            old = S['hash']
            _scan(c)
            if old and S['hash'] != old:
                _log(c, 'le schéma a changé (%s -> %s)' % (old, S['hash']))
            _send(c, '/td/ping', [S['hash'], len(S['order']), VERSION], quiet=True)
    except Exception as ex:
        _err(c, 'exception', 'boucle %s' % ex, send=False)
    cb = c.par.callbacks.eval()
    if cb is not None:
        _later('op(args[0]).module._tick(args[1], args[2])', cb.path, path, token,
               frames=_frames(float(c.par.Pollinterval.eval())))

# ---------- boutons ----------

def _status(c):
    S = _scan(c, write_table=True)
    root = c.par.Root.eval()
    print('bridge %s · mode %s · empreinte %s' % (VERSION, _mode(c), S['hash']))
    print('  OSC In  :', c.par.Oscin.eval(), 'port', c.par.Inport.eval())
    print('  OSC Out :', c.par.Oscout.eval(), c.par.Outhost.eval(), 'port', c.par.Outport.eval())
    print('  boucle : dernier passage il y a %.1f s (ping toutes les %.1f s)' % (absTime.seconds - S['t_tick'], float(c.par.Pinginterval.eval())))
    age = absTime.seconds - S['t_rx']
    print('  Max :', 'connecté' if age < float(c.par.Timeout.eval()) else 'pas de nouvelles',
          '· reçus', S['rx'], '· envoyés', S['tx'], '· erreurs', S['nerr'])
    for alias in S['order']:
        e = S['entries'][alias]
        print('  %-16s %-46s %2d param.  %s' % (alias, e['op'], len(e['pars']),
                                                ' '.join(e['pars'].values())))
    t = c.par.Aliastable.eval()
    if t is not None:
        wait = [t[r, 0].val for r in range(1, t.numRows) if t.numCols > 2 and t[r, 2].val == 'à décider']
        lost = [t[r, 0].val for r in range(1, t.numRows) if t.numCols > 2 and t[r, 2].val == 'introuvable']
        if wait:
            print('  à décider :', ', '.join(wait))
        if lost:
            print('  introuvables :', ', '.join(lost))

def _write_json(c):
    S = _scan(c)
    out = {'version': VERSION, 'hash': S['hash'], 'scripts': []}
    for alias in S['order']:
        e = S['entries'][alias]
        o = op(e['op'])
        pars = []
        for lname, pname in e['pars'].items():
            p = getattr(o.par, pname)
            d = {'name': lname, 'style': p.style, 'page': p.page.name if p.page else '',
                 'label': p.label, 'flags': _flags(p)}
            if not (p.isPulse or p.isMomentary):
                d['default'] = p.default
                d['value'] = _val(p)
            if p.style not in ('Str', 'Menu', 'StrMenu', 'Toggle', 'Pulse', 'Momentary'):
                d['min'] = p.normMin
                d['max'] = p.normMax
            if p.style in ('Menu', 'StrMenu'):
                d['menu'] = list(p.menuNames)
                d['menulabels'] = list(p.menuLabels)
            pars.append(d)
        out['scripts'].append({'alias': alias, 'op': e['op'], 'kind': e['kind'], 'pars': pars})
    path = c.par.Jsonpath.eval() or os.path.join(project.folder, 'bridge_schema.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1, default=str)
    print('bridge : schéma écrit dans', path)

def _inspect(c):
    o = _find(c.par.Root.eval(), c.par.Inspect.eval())
    if o is None:
        print('bridge : opérateur introuvable :', c.par.Inspect.eval())
        return
    pars = o.customPars or o.pars()
    print('bridge : paramètres de', o.path, '(personnalisés)' if o.customPars else '(tous)')
    for p in pars:
        print('  %-24s %-10s %-14s %s = %s' % (p.name, p.style, p.page.name if p.page else '',
                                               p.label, p.eval()))

def onPulse(par):
    c = par.owner
    n = par.name
    if n == 'Createops':
        _ensure_ops(c)
    elif n == 'Publish':
        _publish(c)
    elif n == 'Status':
        _status(c)
    elif n == 'Writejson':
        _write_json(c)
    elif n == 'Inspectgo':
        _inspect(c)
    _ensure_loop(c)
    return

# ---------- cuisson ----------

def onCook(scriptOp):
    c = scriptOp
    S = _S(c)
    try:
        if c.par.Version.eval() != VERSION:
            c.par.Version.readOnly = False
            c.par.Version = VERSION
            c.par.Version.readOnly = True
    except Exception:
        pass
    missing = (c.par.Oscin.eval() is None or c.par.Oscout.eval() is None
               or c.par.Aliastable.eval() is None or c.par.Extratable.eval() is None)
    cb = c.par.callbacks.eval()
    if missing and cb is not None and not S.get('creating'):
        S['creating'] = True
        _later('m = op(args[0]).module; c = op(args[1]); m._ensure_ops(c); c.storage["br"]["creating"] = False',
               cb.path, c.path, frames=1)
    elif not missing:
        _sync_osc(c)
    _ensure_loop(c)
    c.clear()
    c.numSamples = 1
    age = absTime.seconds - S['t_rx']
    for name, v in (('connected', 1.0 if age < float(c.par.Timeout.eval()) else 0.0),
                    ('scripts', len(S['order'])), ('params', S['nparams']),
                    ('rx', S['rx']), ('tx', S['tx']), ('errors', S['nerr'])):
        c.appendChan(name)[0] = v
    return
