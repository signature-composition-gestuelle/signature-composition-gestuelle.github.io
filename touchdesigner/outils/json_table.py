# json_table
# Type : Script DAT — brancher n'importe quel DAT contenant du JSON sur son entrée,
#   coller dans son DAT de callbacks, puis Setup Parameters.
# Aplatit le JSON en tableau : une ligne par valeur (chemin, type, valeur).
#   Le chemin se lit comme en Python : gestureResults.landmarks[0][3].x
# Paramètres : filtre (texte contenu dans le chemin), nombre de lignes max, décimales.
# Version du 28.10.2026.

import json

def onSetupParameters(scriptOp):
    scriptOp.destroyCustomPars()
    page = scriptOp.appendCustomPage('JSON')
    p = page.appendStr('Filter', label='Filtre (texte dans le chemin)')[0]
    p.default = ''
    p.val = ''
    p = page.appendInt('Maxrows', label='Lignes max')[0]
    p.default = 2000
    p.val = 2000
    p = page.appendInt('Decimals', label='Décimales')[0]
    p.default = 4
    p.val = 4
    return

def _flatten(obj, path, rows):
    # Parcours récursif : une ligne par valeur simple
    if isinstance(obj, dict):
        if not obj:
            rows.append((path, 'dict', '{}'))
        for k, v in obj.items():
            _flatten(v, path + '.' + k if path else k, rows)
    elif isinstance(obj, list):
        if not obj:
            rows.append((path, 'list', '[]'))
        for i, v in enumerate(obj):
            _flatten(v, path + '[' + str(i) + ']', rows)
    else:
        rows.append((path, type(obj).__name__, obj))

def onCook(scriptOp):
    scriptOp.clear()
    scriptOp.appendRow(['path', 'type', 'value'])
    if not scriptOp.inputs:
        return
    try:
        data = json.loads(scriptOp.inputs[0].text)
    except Exception as e:
        scriptOp.appendRow(['JSON invalide', '', str(e)])
        return

    rows = []
    _flatten(data, '', rows)

    flt  = scriptOp.par.Filter.eval() if hasattr(scriptOp.par, 'Filter') else ''
    maxr = scriptOp.par.Maxrows.eval() if hasattr(scriptOp.par, 'Maxrows') else 2000
    dec  = scriptOp.par.Decimals.eval() if hasattr(scriptOp.par, 'Decimals') else 4

    shown = 0
    for path, typ, val in rows:
        if flt and flt not in path:
            continue
        if shown >= maxr:
            scriptOp.appendRow(['…', '', str(len(rows)) + ' valeurs au total'])
            break
        if isinstance(val, float):
            val = round(val, dec)
        scriptOp.appendRow([path, typ, val])
        shown += 1
    return
