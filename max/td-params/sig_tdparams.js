// sig_tdparams.js — inspecteur des paramètres TouchDesigner (projet SigNature)
// Objet : [v8ui] (Max 9), fichier dans le même dossier que sig_tdparams.maxpat.
//
// Reçoit du pont TouchDesigner (00_bridge.py) par [spat5.osc.udpreceive @port 10306] :
//   /td/hello, /td/ping, /td/schema/begin|script|par|end, /td/value, /td/state, /td/error
// Envoie au pont par la sortie 0 → [spat5.osc.udpsend 127.0.0.1 @port 10305] :
//   /td/describe, /td/set, /td/pulse
//
// Messages Max acceptés (à la spat5) :
//   /<alias>/<param> <valeur>          règle le paramètre, comme à la souris (envoyé à TD)
//   /<alias>/<page>/<param> <valeur>   idem, la page est facultative
//   /<alias>/<param> get               valeur actuelle → sortie 1
//   /<alias>/<param> ramp <cible> <ms> rampe (nombres seulement) ; stop : arrête la rampe
//   /<alias>/<param> default           revient à la valeur par défaut
//   /<alias>/<param> lock | unlock     verrou (protège des rappels de presets)
//   /<alias>/<bouton>                  appuie sur un bouton (Calibrer…)
//   /<alias>/<menu> <nom ou index>     choix d'un menu
//   /dump  /info  /describe            toutes les valeurs, état, redemander le schéma à TD
//   /preset/save <nom> [page|script|all]   sauve (portée : page affichée, script affiché ou tout)
//   /preset/recall <nom ou numéro> · /preset/undo · /preset/delete <nom> · /preset/rename <ancien> <nouveau>
//   /preset/number <nom> <numéro|none> (une décimale, ex. 21.5 ; enregistré aussitôt)
//   /preset/next · /preset/prev · /preset/first : numéros croissants (rien si le preset courant n'a pas de numéro)
//   /preset/list · /preset/file <nom> (presets/sig_presets_<nom>.json, créé s'il n'existe pas)
//   /preset/scope page|script|all · /preset/verify 0|1 (contrôle après rappel, bouton VÉRIF.) · /concert 0|1
//   Contrôle après rappel : quand tout est parti, un /td/check par script (20 paramètres au plus par
//   message) donne à TD les valeurs attendues ; TD rattrape celles qui manquent et répond /td/checked.
//   Mode concert : réglages bloqués à la souris (les messages passent) ; taper un numéro puis Entrée ;
//   Espace ou → = suivant, ← = précédent, Échap = effacer la saisie ou annuler le dernier rappel.
//   glow 0 à 7 : halo des chiffres, barres et voyants (0 = coupé).
//   theme ambre|vert|cyan · brightness <0.2…1> (luminosité des lettres) · select <alias> [page]
//   typed <code> (depuis [key] → [prepend typed]) · /<alias>/mute 0|1 (coupe l'envoi OSC d'un script)
// Sorties : 0 vers TD · 1 chaque changement en /<alias>/<param> <valeur> (et réponses à get/dump)
//           2 infos et erreurs (connected, info, error …)
//
// Souris : cliquer-glisser sur une barre · Maj = réglage fin · Alt-clic = valeur par défaut ·
//   double-clic sur la valeur = la taper au clavier (Entrée valide, Échap annule) ·
//   clic sur le cadenas = verrou (un paramètre verrouillé ne se règle plus depuis Max ni par les presets) ·
//   clic sur un menu = liste des choix · clic sur le voyant d'un script = couper / rétablir son envoi OSC.
//   Contrôle du schéma : TD annonce le nombre de scripts et de paramètres ; si le compte reçu ne
//   correspond pas (paquets UDP perdus) ou si la fin n'arrive pas en 4 s, l'interface garde l'ancien
//   schéma et redemande tout (5 essais, puis bouton RELIRE en haut à droite).
// Version 0.3.7 du 01.12.2026, 23 h 20.

autowatch = 1;
inlets = 1;
outlets = 3;

mgraphics.init();
mgraphics.relative_coords = 0;
mgraphics.autofill = 0;

var VERSION = '0.3.7';

// ---------------------------------------------------------------- état

var SCH = { order: [], scripts: {}, hash: '', version: '' };   // schéma reçu
var BUILD = null;                                               // schéma en cours de réception
var UI = {
    theme: 'ambre', sel: null, page: {}, hits: [],
    drag: null, edit: null, menu: null, flash: {}, holdUntil: {},
    footer: { text: 'EN ATTENTE DE TOUCHDESIGNER', err: false, t: 0 },
    lastPing: -1e9, connected: false, tdVersion: '', askedAt: -1e9, tries: 0, schemaOk: false, fullpackets: 0,
    pending: {}, ramps: {}, locks: {}, bright: 1.0, concert: false, saveScope: 'page', verify: true, glow: 0, cue: ''
};
var PS = { file: 'defaut', data: { presets: {} }, current: null, undo: null, confirmDel: 0, check: null };   // presets
var SELF = this;
var TIMEOUT = 5000;      // ms sans ping → TD absent
var SEND_MS = 33;        // cadence max d'envoi vers TD (~30 /s)
var HOLD_MS = 300;       // pendant et après un geste, on ignore les retours de TD sur ce paramètre

var THEMES = {
    ambre: { bg: [0.045, 0.035, 0.02], on: [1.0, 0.70, 0.05], mid: [0.62, 0.42, 0.03], ghost: 0.09, frame: [0.30, 0.20, 0.02], alt: [0.35, 0.85, 1.0] },
    vert:  { bg: [0.02, 0.045, 0.03], on: [0.35, 1.0, 0.45], mid: [0.20, 0.60, 0.27], ghost: 0.09, frame: [0.08, 0.28, 0.12], alt: [1.0, 0.80, 0.20] },
    cyan:  { bg: [0.02, 0.04, 0.05], on: [0.35, 0.95, 1.0], mid: [0.20, 0.55, 0.62], ghost: 0.09, frame: [0.07, 0.25, 0.30], alt: [1.0, 0.45, 0.80] }
};
var RED = [1.0, 0.28, 0.2];
var GREEN = [0.3, 1.0, 0.4];

function now() { return Date.now(); }
function T() { return THEMES[UI.theme] || THEMES.ambre; }

// ---------------------------------------------------------------- police 5×7 (matrice de points)

var F = {};
(function () {
    var src = {
        'A': '.###.|#...#|#...#|#####|#...#|#...#|#...#', 'B': '####.|#...#|#...#|####.|#...#|#...#|####.',
        'C': '.###.|#...#|#....|#....|#....|#...#|.###.', 'D': '####.|#...#|#...#|#...#|#...#|#...#|####.',
        'E': '#####|#....|#....|####.|#....|#....|#####', 'F': '#####|#....|#....|####.|#....|#....|#....',
        'G': '.###.|#...#|#....|#.###|#...#|#...#|.####', 'H': '#...#|#...#|#...#|#####|#...#|#...#|#...#',
        'I': '.###.|..#..|..#..|..#..|..#..|..#..|.###.', 'J': '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
        'K': '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', 'L': '#....|#....|#....|#....|#....|#....|#####',
        'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', 'N': '#...#|#...#|##..#|#.#.#|#..##|#...#|#...#',
        'O': '.###.|#...#|#...#|#...#|#...#|#...#|.###.', 'P': '####.|#...#|#...#|####.|#....|#....|#....',
        'Q': '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', 'R': '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
        'S': '.####|#....|#....|.###.|....#|....#|####.', 'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..',
        'U': '#...#|#...#|#...#|#...#|#...#|#...#|.###.', 'V': '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
        'W': '#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.', 'X': '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
        'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', 'Z': '#####|....#|...#.|..#..|.#...|#....|#####',
        '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', '1': '..#..|.##..|..#..|..#..|..#..|..#..|.###.',
        '2': '.###.|#...#|....#|...#.|..#..|.#...|#####', '3': '#####|...#.|..#..|...#.|....#|#...#|.###.',
        '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', '5': '#####|#....|####.|....#|....#|#...#|.###.',
        '6': '..##.|.#...|#....|####.|#...#|#...#|.###.', '7': '#####|....#|...#.|..#..|.#...|.#...|.#...',
        '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.', '9': '.###.|#...#|#...#|.####|....#|...#.|.##..',
        ' ': '.....|.....|.....|.....|.....|.....|.....', '!': '..#..|..#..|..#..|..#..|..#..|.....|..#..',
        '"': '.#.#.|.#.#.|.#.#.|.....|.....|.....|.....', '#': '.#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.',
        '%': '##...|##..#|...#.|..#..|.#...|#..##|...##', '&': '.##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#',
        "'": '..#..|..#..|.#...|.....|.....|.....|.....', '(': '...#.|..#..|.#...|.#...|.#...|..#..|...#.',
        ')': '.#...|..#..|...#.|...#.|...#.|..#..|.#...', '*': '.....|..#..|#.#.#|.###.|#.#.#|..#..|.....',
        '+': '.....|..#..|..#..|#####|..#..|..#..|.....', ',': '.....|.....|.....|.....|.##..|..#..|.#...',
        '-': '.....|.....|.....|#####|.....|.....|.....', '.': '.....|.....|.....|.....|.....|.##..|.##..',
        '/': '.....|....#|...#.|..#..|.#...|#....|.....', ':': '.....|.##..|.##..|.....|.##..|.##..|.....',
        ';': '.....|.##..|.##..|.....|.##..|..#..|.#...', '<': '...#.|..#..|.#...|#....|.#...|..#..|...#.',
        '=': '.....|.....|#####|.....|#####|.....|.....', '>': '.#...|..#..|...#.|....#|...#.|..#..|.#...',
        '?': '.###.|#...#|....#|...#.|..#..|.....|..#..', '_': '.....|.....|.....|.....|.....|.....|#####',
        '[': '.###.|.#...|.#...|.#...|.#...|.#...|.###.', ']': '.###.|...#.|...#.|...#.|...#.|...#.|.###.',
        '|': '..#..|..#..|..#..|..#..|..#..|..#..|..#..', '°': '.##..|#..#.|#..#.|.##..|.....|.....|.....',
        '²': '.##..|...#.|..#..|.###.|.....|.....|.....', '×': '.....|#...#|.#.#.|..#..|.#.#.|#...#|.....',
        '…': '.....|.....|.....|.....|.....|.....|#.#.#', '·': '.....|.....|.....|..#..|.....|.....|.....',
        '←': '.....|..#..|.#...|#####|.#...|..#..|.....', '→': '.....|..#..|...#.|#####|...#.|..#..|.....',
        '▸': '.#...|.##..|.###.|.####|.###.|.##..|.#...', '◂': '...#.|..##.|.###.|####.|.###.|..##.|...#.',
        '—': '.....|.....|.....|#####|.....|.....|.....', '–': '.....|.....|.....|#####|.....|.....|.....',
        '$': '..#..|.####|#.#..|.###.|..#.#|####.|..#..', '@': '.###.|#...#|#.###|#.#.#|#.###|#....|.###.'
    };
    for (var k in src) {
        var rows = src[k].split('|'), pts = [];
        for (var r = 0; r < 7; r++) for (var c = 0; c < 5; c++) if (rows[r].charAt(c) === '#') pts.push([c, r]);
        F[k] = pts;
    }
})();

// accents : [lettre de base, marque] ; les marques se dessinent au-dessus (ou au-dessous pour la cédille)
var ACC = {
    'É': ['E', 'aigu'], 'È': ['E', 'grave'], 'Ê': ['E', 'circ'], 'Ë': ['E', 'trema'],
    'À': ['A', 'grave'], 'Â': ['A', 'circ'], 'Ä': ['A', 'trema'], 'Ù': ['U', 'grave'], 'Û': ['U', 'circ'],
    'Ü': ['U', 'trema'], 'Ô': ['O', 'circ'], 'Ö': ['O', 'trema'], 'Î': ['I', 'circ'], 'Ï': ['I', 'trema'],
    'Ç': ['C', 'cedille']
};
var MARKS = {
    aigu: [[3, -2], [2, -1]], grave: [[1, -2], [2, -1]], circ: [[2, -2], [1, -1], [3, -1]],
    trema: [[1, -1], [3, -1]], cedille: [[2, 7], [1, 8]]
};

function normText(s) {
    s = String(s).replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/[’‘]/g, "'").replace(/[«»“”]/g, '"');
    return s.toUpperCase();
}

// largeur d'un texte en pas de points
function dmCols(s) { return normText(s).length * 6 - 1; }

// dessine un texte en matrice de points ; renvoie la largeur ; pitch = taille d'un pas en pixels
// maxw : largeur disponible (le texte est réduit puis tronqué par « … »)
function dmText(g, s, x, y, pitch, col, maxw, alpha) {
    var t = normText(s);
    if (maxw) {
        var minp = Math.max(1.0, pitch * 0.72);
        while (t.length * 6 * pitch > maxw && pitch > minp) pitch *= 0.94;
        var maxc = Math.floor((maxw + pitch) / (6 * pitch));
        if (t.length > maxc) t = t.substring(0, Math.max(0, maxc - 1)) + '…';
    }
    var d = pitch * 0.82, al = alpha === undefined ? 1 : alpha;
    if (col !== T().bg) al *= UI.bright;          // luminosité réglable (sauf texte en vidéo inversée)
    var out = g;
    g.set_source_rgba(col[0], col[1], col[2], al);
    for (var i = 0; i < t.length; i++) {
        var ch = t.charAt(i), mk = null;
        if (ACC[ch]) { mk = MARKS[ACC[ch][1]]; ch = ACC[ch][0]; }
        var pts = F[ch] || F['?'];
        var ox = x + i * 6 * pitch;
        for (var p = 0; p < pts.length; p++) out.rectangle(ox + pts[p][0] * pitch, y + pts[p][1] * pitch, d, d);
        if (mk) for (var m = 0; m < mk.length; m++) out.rectangle(ox + mk[m][0] * pitch, y + mk[m][1] * pitch, d, d);
    }
    g.fill();
    return t.length * 6 * pitch;
}

// ---------------------------------------------------------------- afficheur 7 segments

var SEG = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc',
    '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '', 'E': 'adefg', 'r': 'eg', 'o': 'cdeg',
    'n': 'ceg', 'F': 'aefg', 'L': 'def', 'P': 'abefg', 'A': 'abcefg', 'U': 'bcdef', 'H': 'bcefg', '_': 'd'
};

function segPath(g, which, x, y, w, h, t) {
    var hh = h / 2, s = t * 0.35;
    var R = {
        a: [x + s, y, w - 2 * s, t], d: [x + s, y + h - t, w - 2 * s, t], g: [x + s, y + hh - t / 2, w - 2 * s, t],
        f: [x, y + s, t, hh - 2 * s], b: [x + w - t, y + s, t, hh - 2 * s],
        e: [x, y + hh + s, t, hh - 2 * s], c: [x + w - t, y + hh + s, t, hh - 2 * s]
    };
    for (var i = 0; i < which.length; i++) { var r = R[which.charAt(i)]; if (r) g.rectangle(r[0], r[1], r[2], r[3]); }
}

// enregistreur de rectangles (pour dessiner un même ensemble avec halo puis net)
function Rec() { this.r = []; }
Rec.prototype.rectangle = function (x, y, w, h) { this.r.push([x, y, w, h]); };

// couches du halo par niveau : [élargissement en pixels, opacité]
var GLOW = [
    [],
    [[1.6, 0.16]],
    [[3.2, 0.07], [1.6, 0.16]],
    [[4.5, 0.05], [2.6, 0.09], [1.3, 0.18]],
    [[7.0, 0.07], [4.2, 0.10], [2.2, 0.16], [1.1, 0.24]],
    [[10.0, 0.08], [6.5, 0.10], [4.0, 0.14], [2.0, 0.20], [1.0, 0.30]],
    [[13.0, 0.08], [9.0, 0.10], [5.5, 0.13], [3.0, 0.18], [1.5, 0.26], [0.8, 0.34]],
    [[16.0, 0.09], [11.0, 0.11], [7.0, 0.14], [4.0, 0.19], [2.0, 0.27], [1.0, 0.36]]
];

// dessine les rectangles allumés, avec un halo si glow > 0
function paintLit(g, rects, col, alpha, level, scale) {
    if (!rects.length) return;
    var layers = GLOW[level === undefined ? UI.glow : level] || [];
    scale = scale || 1;
    for (var l = 0; l < layers.length; l++) {
        var e = layers[l][0] * scale;
        g.set_source_rgba(col[0], col[1], col[2], layers[l][1] * alpha);
        for (var i = 0; i < rects.length; i++) { var r = rects[i]; g.rectangle_rounded(r[0] - e, r[1] - e, r[2] + 2 * e, r[3] + 2 * e, 2 * e, 2 * e); }
        g.fill();
    }
    g.set_source_rgba(col[0], col[1], col[2], alpha);
    for (var j = 0; j < rects.length; j++) { var q = rects[j]; g.rectangle(q[0], q[1], q[2], q[3]); }
    g.fill();
}

// valeur numérique alignée sur la virgule : INT cases avant, DEC cases après (cases fixes pour toutes les lignes),
// partie décimale plus sombre, virgule grosse. Renvoie false si la valeur ne tient pas (on retombe sur segText).
var INT = 4, DEC = 3;
function segNumber(g, p, x, y, w, h) {
    var th = T(), d = decimals(p), v = Number(p.val);
    var s = v.toFixed(d), neg = s.charAt(0) === '-';
    if (neg) s = s.substring(1);
    var parts = s.split('.'), ip = parts[0], fp = parts[1] || '';
    if (ip.length + (neg ? 1 : 0) > INT || fp.length > DEC) return false;
    if (neg) ip = '-' + ip;
    var dw = h * 0.5, gap = h * 0.22, t = Math.max(1.2, h * 0.11), dpw = Math.max(3, h * 0.28);
    var total = (INT + DEC) * (dw + gap) + dpw;
    var x0 = x + w - total, xdp = x0 + INT * (dw + gap);
    // cases éteintes (ombre des 8)
    g.set_source_rgba(th.on[0], th.on[1], th.on[2], th.ghost);
    for (var k = 0; k < INT + DEC; k++) {
        var cx = k < INT ? x0 + k * (dw + gap) : xdp + dpw + (k - INT) * (dw + gap);
        segPath(g, 'abcdefg', cx, y, dw, h, t);
    }
    var ds = dpw * 0.8, dpx = xdp - gap + (gap + dpw - ds) / 2;   // virgule centrée entre les deux parties
    g.rectangle(dpx, y + h - ds, ds, ds);
    g.fill();
    // partie entière (pleine luminosité)
    var ri = new Rec();
    for (var i = 0; i < ip.length; i++) {
        var cxi = x0 + (INT - ip.length + i) * (dw + gap);
        segPath(ri, SEG[ip.charAt(i)] !== undefined ? SEG[ip.charAt(i)] : 'g', cxi, y, dw, h, t);
    }
    if (d > 0) ri.rectangle(dpx, y + h - ds, ds, ds);
    paintLit(g, ri.r, th.on, UI.bright);
    // partie décimale (plus sombre)
    var rf = new Rec();
    for (var j = 0; j < fp.length; j++) segPath(rf, SEG[fp.charAt(j)], xdp + dpw + j * (dw + gap), y, dw, h, t);
    paintLit(g, rf.r, th.on, UI.bright * 0.5);
    return true;
}

// dessine une valeur en 7 segments, alignée à droite dans [x, x+w] ; ndig = nombre de cases
function segText(g, str, x, y, w, h, col, ndig) {
    var cells = [];
    for (var i = 0; i < str.length; i++) {
        var ch = str.charAt(i);
        if (ch === '.' && cells.length) { cells[cells.length - 1].dp = true; continue; }
        cells.push({ ch: ch, dp: false });
    }
    ndig = Math.max(ndig || cells.length, cells.length);
    var dw = h * 0.5, gap = h * 0.22, t = Math.max(1.2, h * 0.11);
    var total = ndig * (dw + gap);
    var x0 = x + w - total;
    var th = T();
    for (var k = 0; k < ndig; k++) {
        var cx = x0 + k * (dw + gap);
        g.set_source_rgba(th.on[0], th.on[1], th.on[2], th.ghost);
        segPath(g, 'abcdefg', cx, y, dw, h, t);
        g.rectangle(cx + dw + gap * 0.25, y + h - t, t, t);
        g.fill();
    }
    var off = ndig - cells.length, rc = new Rec();
    for (var j = 0; j < cells.length; j++) {
        var cx2 = x0 + (j + off) * (dw + gap);
        segPath(rc, SEG[cells[j].ch] !== undefined ? SEG[cells[j].ch] : 'g', cx2, y, dw, h, t);
        if (cells[j].dp) rc.rectangle(cx2 + dw + gap * 0.25, y + h - t, t, t);
    }
    paintLit(g, rc.r, col, UI.bright);
}

// ---------------------------------------------------------------- schéma et valeurs

function isNum(p) { return ['Toggle', 'Menu', 'StrMenu', 'Str', 'Pulse', 'Momentary'].indexOf(p.style) < 0; }
function isPulse(p) { return p.style === 'Pulse' || p.style === 'Momentary'; }
function keyOf(a, n) { return a + '/' + n; }

function findPar(alias, name) {
    var s = SCH.scripts[alias];
    if (!s) return null;
    return s.par[String(name).toLowerCase()] || null;
}

function decimals(p) {
    if (p.style === 'Int') return 0;
    var span = Math.abs(p.max - p.min);
    if (span >= 500) return 0;
    if (span >= 20) return 1;
    if (span >= 2) return 2;
    return 3;
}

function fmt(p, v) {
    if (isPulse(p)) return '';
    if (p.style === 'Toggle') return v ? 'ON' : 'OFF';
    if (!isNum(p)) return String(v);
    var s = Number(v).toFixed(decimals(p));
    if (s.replace('-', '').replace('.', '').length > 7) s = Number(v).toPrecision(4);
    return s;
}

function menuLabel(p, v) {
    var i = p.menu.indexOf(String(v));
    return i >= 0 && p.menuLabels[i] ? p.menuLabels[i] : String(v);
}

// lecture d'un message /td/schema/par ; renvoie null si le message est mal formé
function parsePar(a) {
    var st0 = String(a[2]);
    if ((st0 === 'Pulse' || st0 === 'Momentary') && a.length >= 5 && a.length < 13) {
        // ancien pont (< 0.1.3) : les chaînes vides des boutons ont pu disparaître en route
        return { alias: String(a[0]), name: String(a[1]).toLowerCase(), style: st0, page: String(a[3]),
                 label: String(a[4]), def: '', val: '', min: 0, max: 1, cmin: false, cmax: false, flags: '',
                 menu: [], menuLabels: [] };
    }
    if (a.length < 13) return null;
    var n = parseInt(a[12], 10) || 0;
    if (a.length < 13 + 2 * n) return null;
    var st = String(a[2]);
    var dash = function (v) { return v === '-' ? '' : v; };
    var p = {
        alias: String(a[0]), name: String(a[1]).toLowerCase(), style: st, page: String(a[3]),
        label: String(a[4]), def: dash(a[5]), val: dash(a[6]), min: Number(a[7]), max: Number(a[8]),
        cmin: Number(a[9]) === 1, cmax: Number(a[10]) === 1, flags: String(a[11] === '-' ? '' : a[11]),
        menu: a.slice(13, 13 + n).map(String), menuLabels: a.slice(13 + n, 13 + 2 * n).map(String)
    };
    if (p.style === 'Toggle') { p.def = Number(p.def) ? 1 : 0; p.val = Number(p.val) ? 1 : 0; }
    else if (isNum(p)) { p.def = Number(p.def); p.val = Number(p.val); if (!(p.max > p.min)) p.max = p.min + 1; }
    return p;
}

function onSchema(addr, a) {
    if (addr === '/td/schema/begin') {
        BUILD = { order: [], scripts: {}, hash: String(a[0]), version: String(a[3] || ''),
                  wantS: Number(a[1]), wantP: Number(a[2]), t0: now() };
    } else if (addr === '/td/schema/script') {
        if (!BUILD) return;
        var al = String(a[0]);
        BUILD.order.push(al);
        BUILD.scripts[al] = { alias: al, op: String(a[1]), npars: Number(a[2]), bypass: Number(a[3]) === 1,
                              pages: [], list: [], par: {} };
    } else if (addr === '/td/schema/par') {
        if (!BUILD) return;
        var p = parsePar(a);
        if (!p) { info('schéma : paramètre mal formé (' + a.slice(0, 2).join(' ') + ')', true); return; }
        var s = BUILD.scripts[p.alias];
        if (!s) return;
        if (s.pages.indexOf(p.page) < 0) s.pages.push(p.page);
        s.list.push(p);
        s.par[p.name] = p;
        if (UI.locks[keyOf(p.alias, p.name)] === undefined && p.flags.indexOf('l') >= 0) UI.locks[keyOf(p.alias, p.name)] = true;
    } else if (addr === '/td/schema/end') {
        if (!BUILD) { schemaFailed('fin reçue sans début'); return; }
        var got = 0;
        for (var j = 0; j < BUILD.order.length; j++) {
            var sj = BUILD.scripts[BUILD.order[j]];
            got += sj.list.length;
            if (sj.list.length !== sj.npars) { schemaFailed(sj.alias + ' : ' + sj.list.length + '/' + sj.npars + ' paramètres'); return; }
        }
        if (BUILD.order.length !== BUILD.wantS || got !== BUILD.wantP || String(a[0]) !== BUILD.hash) {
            schemaFailed(BUILD.order.length + '/' + BUILD.wantS + ' scripts, ' + got + '/' + BUILD.wantP + ' paramètres');
            return;
        }
        SCH = BUILD; BUILD = null; UI.tries = 0; UI.schemaOk = true;
        if (!UI.sel || !SCH.scripts[UI.sel]) UI.sel = firstWithPars();
        var np = 0;
        for (var i = 0; i < SCH.order.length; i++) np += SCH.scripts[SCH.order[i]].list.length;
        info('schéma reçu : ' + SCH.order.length + ' scripts, ' + np + ' paramètres');
        outlet(2, 'schema', SCH.hash, SCH.order.length, np);
    }
    mgraphics.redraw();
}

// schéma incomplet : on garde l'ancien et on redemande (5 essais au plus)
function schemaFailed(why) {
    BUILD = null;
    UI.schemaOk = false;
    UI.tries++;
    if (UI.tries <= 5) {
        info('schéma incomplet (' + why + ') : nouvelle demande ' + UI.tries + '/5', true);
        retryTask.schedule(800 + 400 * UI.tries);
    } else {
        info('schéma incomplet après 5 essais (' + why + ') : cliquer RELIRE', true);
    }
    outlet(2, 'schema_incomplete', why);
    mgraphics.redraw();
}
var retryTask = new Task(function () { UI.askedAt = now(); toTD('/td/describe', []); }, this);

function relire() { UI.tries = 0; BUILD = null; UI.askedAt = now(); toTD('/td/describe', []); footer('SCHÉMA REDEMANDÉ À TD'); }

// paquet OSC groupé non décodé par spat5.osc.udpreceive : ignoré (le contrôle du schéma redemande si besoin)
function FullPacket() {
    UI.fullpackets++;
    if (UI.fullpackets === 1) info('paquet OSC groupé (FullPacket) ignoré', true);
}

function firstWithPars() {
    for (var i = 0; i < SCH.order.length; i++) if (SCH.scripts[SCH.order[i]].list.length) return SCH.order[i];
    return SCH.order[0] || null;
}

// règle une valeur. source : 'ui' (souris, clavier), 'msg' (message Max), 'td' (retour du pont)
function setVal(p, v, source) {
    var k = keyOf(p.alias, p.name);
    if (p.style === 'Toggle') v = (typeof v === 'string') ? (['1', 'on', 'oui', 'true'].indexOf(v.toLowerCase()) >= 0 ? 1 : 0) : (Number(v) >= 0.5 ? 1 : 0);
    else if (p.style === 'Menu' || p.style === 'StrMenu') {
        if (typeof v === 'number') { var idx = Math.round(v); if (idx < 0 || idx >= p.menu.length) { err('index de menu hors limites : ' + k + ' ' + v); return false; } v = p.menu[idx]; }
        else {
            v = String(v);
            if (p.menu.indexOf(v) < 0) {
                var li = p.menuLabels.indexOf(v), lo = p.menu.map(function (m) { return m.toLowerCase(); }).indexOf(v.toLowerCase());
                if (li >= 0) v = p.menu[li]; else if (lo >= 0) v = p.menu[lo];
                else if (p.style === 'Menu') { err('choix inconnu pour ' + k + ' : ' + v + ' (' + p.menu.join(' ') + ')'); return false; }
            }
        }
    } else if (p.style === 'Str') v = String(v);
    else {
        v = Number(v);
        if (isNaN(v)) { err('valeur non numérique pour ' + k); return false; }
        if (p.style === 'Int') v = Math.round(v);
        if (source !== 'td') { if (p.cmin && v < p.min) v = p.min; if (p.cmax && v > p.max) v = p.max; }
    }
    if (source === 'td') {
        if ((UI.holdUntil[k] || 0) > now() || (UI.drag && UI.drag.key === k)) return false;
        p.val = v;
    } else {
        if (p.flags.indexOf('r') >= 0) { if (source !== 'recall') err('lecture seule : ' + k); return false; }
        if (UI.locks[k]) {
            if (source === 'recall') return 'locked';
            footer(k + ' EST VERROUILLÉ (CLIQUER SUR LE CADENAS)', true); mgraphics.redraw(); return false;
        }
        p.val = v;
        UI.pending[k] = p;
        UI.holdUntil[k] = now() + HOLD_MS;
        if (source !== 'recall') footer(p.alias + '/' + p.name + ' ← ' + fmtShow(p));
    }
    outlet(1, '/' + p.alias + '/' + p.name, p.val);
    mgraphics.redraw();
    return true;
}

function fmtShow(p) { return (p.style === 'Menu' || p.style === 'StrMenu') ? menuLabel(p, p.val) : fmt(p, p.val); }

function pulse(p, source) {
    var k = keyOf(p.alias, p.name);
    toTD('/td/pulse', [p.alias, p.name]);
    UI.flash[k] = now() + 250;
    footer(p.alias + '/' + p.name + ' · BOUTON');
    outlet(1, '/' + p.alias + '/' + p.name, 'bang');
    flashTask.schedule(260);
    mgraphics.redraw();
}

function toTD(addr, args) { outlet(0, [addr].concat(args)); }

// envoi vers TD, au plus MAX_SEND messages par tour (un rappel de preset part en quelques tours)
var MAX_SEND = 16;
function flushPending() {
    var n = 0;
    for (var k in UI.pending) {
        if (n >= MAX_SEND) break;
        var p = UI.pending[k];
        toTD('/td/set', [p.alias, p.name, p.val]);
        delete UI.pending[k];
        n++;
    }
}

// rampes
function stepRamps() {
    var t = now(), any = false;
    for (var k in UI.ramps) {
        var r = UI.ramps[k], f = Math.min(1, (t - r.t0) / r.dur);
        setVal(r.p, r.from + (r.to - r.from) * f, 'msg');
        if (f >= 1) delete UI.ramps[k]; else any = true;
    }
    return any;
}

var sendTask = new Task(function () {
    if (BUILD && now() - BUILD.t0 > 4000) schemaFailed('fin du schéma non reçue');
    stepRamps();
    flushPending();
    runCheck();
    var t = now();
    var c = t - UI.lastPing < TIMEOUT;
    if (c !== UI.connected) {
        UI.connected = c;
        outlet(2, 'connected', c ? 1 : 0);
        info(c ? 'TouchDesigner connecté' : 'TouchDesigner absent (pas de ping depuis ' + TIMEOUT / 1000 + ' s)', !c);
    }
    if (UI.footer.t && t - UI.footer.t > 6000 && !UI.footer.err) { UI.footer.text = ''; UI.footer.t = 0; mgraphics.redraw(); }
}, this);
sendTask.interval = SEND_MS;
sendTask.repeat();

var flashTask = new Task(function () { mgraphics.redraw(); }, this);

// ---------------------------------------------------------------- messages d'info et d'erreur

function footer(s, isErr) { UI.footer = { text: s, err: !!isErr, t: now() }; mgraphics.redraw(); }
function info(s, isErr) { post('td-params : ' + s + '\n'); outlet(2, isErr ? 'error' : 'info', s); footer(s, isErr); }
function err(s) { info(s, true); }

function lev(a, b) {
    var m = [], i, j;
    for (i = 0; i <= a.length; i++) m[i] = [i];
    for (j = 0; j <= b.length; j++) m[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
        m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
    return m[a.length][b.length];
}
function closest(word, list) {
    var best = null, bd = 1e9;
    for (var i = 0; i < list.length; i++) { var d = lev(word, list[i]); if (d < bd) { bd = d; best = list[i]; } }
    return (best !== null && bd <= Math.max(2, word.length / 3)) ? best : null;
}

// ---------------------------------------------------------------- réception

function anything() {
    var addr = messagename;
    var a = Array.prototype.slice.call(arguments);
    if (addr.indexOf('/td/') === 0) { fromTD(addr, a); return; }
    if (addr.charAt(0) === '/') { control(addr, a); return; }
    err('message inconnu : ' + addr);
}

function fromTD(addr, a) {
    var t = now();
    if (addr === '/td/ping') {
        UI.lastPing = t;
        UI.tdVersion = String(a[2] || '');
        if ((!SCH.hash || String(a[0]) !== SCH.hash) && !BUILD && UI.tries === 0 && t - UI.askedAt > 3000) {
            UI.askedAt = t;
            toTD('/td/describe', []);
        }
        mgraphics.redraw();
    } else if (addr === '/td/hello') {
        UI.lastPing = t; UI.tdVersion = String(a[0] || '');
        UI.askedAt = t; toTD('/td/describe', []);
    } else if (addr.indexOf('/td/schema/') === 0) {
        UI.lastPing = t;
        onSchema(addr, a);
    } else if (addr === '/td/value') {
        var p = findPar(String(a[0]), String(a[1]));
        if (p) setVal(p, a.length > 3 ? a.slice(2).join(' ') : a[2], 'td');
    } else if (addr === '/td/state') {
        var s = SCH.scripts[String(a[0])];
        if (s && a[1] === 'bypass') { s.bypass = Number(a[2]) === 1; mgraphics.redraw(); }
    } else if (addr === '/td/checked') {
        onChecked(a);
    } else if (addr === '/td/error') {
        err('TD : ' + a.join(' '));
    }
}

// messages à la spat5 : /<alias>/<param> …, /<alias>/<page>/<param> …, /dump, /info, /describe
function control(addr, a) {
    var parts = addr.split('/').filter(function (x) { return x.length; });
    if (parts.length === 1) {
        var cmd = parts[0];
        if (cmd === 'dump') { dumpAll(); return; }
        if (cmd === 'info') { infoOut(); return; }
        if (cmd === 'describe') { relire(); return; }
        if (cmd === 'concert') { concert(a.length ? a[0] : 1); return; }
        err('commande inconnue : ' + addr);
        return;
    }
    if (parts[0] === 'preset') { presetCmd(parts[1], a); return; }
    var alias = parts[0], name = parts[parts.length - 1];
    var s = SCH.scripts[alias];
    if (!s) {
        var sug = closest(alias, SCH.order);
        err('script inconnu : ' + alias + (sug ? ' ; voulais-tu ' + sug + ' ?' : ''));
        return;
    }
    if (name.toLowerCase() === 'mute' && parts.length === 2) { setMute(s, a.length ? Number(a[0]) : 1); return; }
    var p = s.par[name.toLowerCase()];
    if (!p) {
        var sp = closest(name.toLowerCase(), Object.keys(s.par));
        err('paramètre inconnu : ' + alias + '/' + name + (sp ? ' ; voulais-tu ' + alias + '/' + sp + ' ?' : ''));
        return;
    }
    var k = keyOf(p.alias, p.name);
    if (isPulse(p)) { pulse(p, 'msg'); return; }
    var w = a.length ? a[0] : null;
    if (w === null) { err('valeur manquante : ' + k); return; }
    if (w === 'get') { outlet(1, '/' + p.alias + '/' + p.name, p.val); return; }
    if (w === 'default') { setVal(p, p.def, 'msg'); return; }
    if (w === 'lock' || w === 'unlock') { UI.locks[k] = (w === 'lock'); saveConfigSoon(); mgraphics.redraw(); footer(k + (w === 'lock' ? ' VERROUILLÉ' : ' DÉVERROUILLÉ')); return; }
    if (w === 'stop') { delete UI.ramps[k]; return; }
    if (w === 'ramp') {
        if (!isNum(p)) { err('rampe impossible (pas un nombre) : ' + k); return; }
        var to = Number(a[1]), dur = Math.max(1, Number(a[2]) || 0);
        if (isNaN(to)) { err('rampe : cible manquante pour ' + k); return; }
        UI.ramps[k] = { p: p, from: Number(p.val), to: to, t0: now(), dur: dur };
        return;
    }
    if (w === 'set' && a.length > 1) a = a.slice(1);
    delete UI.ramps[k];
    setVal(p, p.style === 'Str' ? a.join(' ') : a[0], 'msg');
}

// interrupteurs d'envoi d'un script : les Toggle de la page OSC dont le nom contient « send »
function sendToggles(s) {
    return s.list.filter(function (p) { return p.style === 'Toggle' && p.page.toLowerCase() === 'osc' && p.name.indexOf('send') >= 0; });
}
function isMuted(s) {
    var t = sendToggles(s);
    return t.length > 0 && t.every(function (p) { return !Number(p.val); });
}
// coupe (1) ou rétablit (0) l'envoi OSC d'un script ; au rétablissement, chaque interrupteur reprend son état d'avant
function setMute(s, m) {
    var t = sendToggles(s);
    if (!t.length) { err(s.alias + ' : pas d\'interrupteur d\'envoi OSC'); return; }
    if (m) {
        s.before = {};
        t.forEach(function (p) { s.before[p.name] = Number(p.val); });
        t.forEach(function (p) { setVal(p, 0, 'msg'); });
    } else {
        var b = s.before || {}, any = t.some(function (p) { return b[p.name]; });
        t.forEach(function (p) { setVal(p, any ? b[p.name] : 1, 'msg'); });
        s.before = null;
    }
}

function dumpAll() {
    for (var i = 0; i < SCH.order.length; i++) {
        var s = SCH.scripts[SCH.order[i]];
        for (var j = 0; j < s.list.length; j++) {
            var p = s.list[j];
            if (!isPulse(p)) outlet(1, '/' + p.alias + '/' + p.name, p.val);
        }
    }
}

function infoOut() {
    var np = 0;
    for (var i = 0; i < SCH.order.length; i++) np += SCH.scripts[SCH.order[i]].list.length;
    outlet(2, 'info', 'connected', UI.connected ? 1 : 0, 'td', UI.tdVersion || '-', 'hash', SCH.hash || '-',
           'scripts', SCH.order.length, 'params', np, 'ui', VERSION);
}

// autres messages
function theme(name) {
    if (!THEMES[name]) { err('thème inconnu : ' + name + ' (ambre vert cyan)'); return; }
    UI.theme = name; saveConfigSoon(); mgraphics.redraw();
}
function select(alias, page) {
    if (!SCH.scripts[alias]) { err('script inconnu : ' + alias); return; }
    UI.sel = alias;
    if (page !== undefined) UI.page[alias] = String(page);
    saveConfigSoon();
    mgraphics.redraw();
}
function describe() { relire(); }
function glow(v) { UI.glow = Math.max(0, Math.min(7, Math.round(Number(v) || 0))); saveConfigSoon(); mgraphics.redraw(); }
function brightness(v) { UI.bright = Math.max(0.2, Math.min(1, Number(v) || 1)); saveConfigSoon(); mgraphics.redraw(); }
function loadbang() { describeTask.schedule(300); initTask.schedule(100); }
var describeTask = new Task(function () { describe(); }, this);

// touches (depuis [key] → [prepend typed]) : saisie d'une valeur
function typed(code) {
    code = Number(code);
    if (!UI.edit) {
        if (UI.concert) {
            if ((code >= 48 && code <= 57) || code === 46) { if (UI.cue.length < 6) UI.cue += String.fromCharCode(code); }
            else if (code === 8 || code === 127) UI.cue = UI.cue.slice(0, -1);
            else if (code === 13 || code === 3) { if (UI.cue) { var c = UI.cue; UI.cue = ''; recallPreset(c); } }
            else if (code === 27) { if (UI.cue) UI.cue = ''; else undoRecall(); }
            else if (code === 32 || code === 29) stepPreset(1);
            else if (code === 28) stepPreset(-1);
            mgraphics.redraw();
        }
        return;
    }
    if (UI.edit.kind === 'name') { typedName(code); return; }
    if (UI.edit.kind === 'num') {
        var e2 = UI.edit;
        if (code === 13 || code === 3) { UI.edit = null; setNumber(e2.name, e2.buf === '' ? 'none' : e2.buf); }
        else if (code === 27) UI.edit = null;
        else if (code === 8 || code === 127) e2.buf = e2.buf.slice(0, -1);
        else if ((code >= 48 && code <= 57) || code === 46) e2.buf += String.fromCharCode(code);
        mgraphics.redraw();
        return;
    }
    var e = UI.edit, p = e.p;
    if (code === 13 || code === 3) {
        var ok = setVal(p, p.style === 'Str' ? e.buf : (e.buf === '' ? p.val : Number(e.buf)), 'ui');
        UI.edit = null;
        if (!ok) footer('VALEUR REFUSÉE', true);
    } else if (code === 27) { UI.edit = null; }
    else if (code === 8 || code === 127) { e.buf = e.buf.slice(0, -1); }
    else if (code >= 32 && code < 127) {
        var ch = String.fromCharCode(code);
        if (p.style === 'Str' || '0123456789.-'.indexOf(ch) >= 0) e.buf += ch;
    }
    mgraphics.redraw();
}


// ---------------------------------------------------------------- fichiers (presets et configuration)

var CFG_NAME = 'sig_tdparams_config.json';

function folder() {
    var fp = '';
    try { fp = SELF.patcher.filepath; } catch (e) { }
    if (!fp) { try { fp = patcher.filepath; } catch (e2) { } }
    if (!fp) return null;
    return fp.substring(0, fp.lastIndexOf('/') + 1);
}

function fileExists(path) {
    try { var f = new File(path, 'read'); var ok = f.isopen; f.close(); return ok; } catch (e) { return true; }
}

function readJSON(path) {
    if (!fileExists(path)) return null;
    try { var d = new Dict(); d.import_json(path); return JSON.parse(d.stringify()); }
    catch (e) { post('td-params : lecture impossible ' + path + ' (' + e + ')\n'); return null; }
}

function writeJSON(path, obj) {
    try { var d = new Dict(); d.parse(JSON.stringify(obj)); d.export_json(path); return true; }
    catch (e) { err('écriture impossible : ' + path + ' (' + e + ')'); return false; }
}

function cleanName(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9_\-]+/g, '_').replace(/^_+|_+$/g, '') || 'defaut';
}

function presetPath(name) { var f = folder(); return f ? f + 'presets/sig_presets_' + name + '.json' : null; }

function saveConfig() {
    var f = folder();
    if (!f) return;
    var locks = {};
    for (var k in UI.locks) {
        var i = k.indexOf('/'), a = k.substring(0, i), n = k.substring(i + 1);
        (locks[a] = locks[a] || {})[n] = UI.locks[k] ? 1 : 0;
    }
    writeJSON(f + CFG_NAME, { version: VERSION, presets_file: PS.file, theme: UI.theme, brightness: UI.bright,
                              save_scope: UI.saveScope, verify: UI.verify ? 1 : 0, glow: UI.glow, script: UI.sel || '', pages: UI.page, locks: locks });
}
var cfgTask = new Task(function () { saveConfig(); }, this);
function saveConfigSoon() { cfgTask.cancel(); cfgTask.schedule(1200); }

function loadConfig() {
    var f = folder();
    if (!f) { info('patch non enregistré : presets et configuration indisponibles', true); return; }
    var c = readJSON(f + CFG_NAME);
    if (c) {
        if (THEMES[c.theme]) UI.theme = c.theme;
        if (c.brightness) UI.bright = Math.max(0.2, Math.min(1, Number(c.brightness)));
        if (['page', 'script', 'all'].indexOf(c.save_scope) >= 0) UI.saveScope = c.save_scope;
        if (c.verify !== undefined) UI.verify = !!Number(c.verify);
        if (c.glow !== undefined) UI.glow = Math.max(0, Math.min(7, Math.round(Number(c.glow) || 0)));
        if (c.script) UI.sel = UI.sel || c.script;
        if (c.pages) for (var a in c.pages) UI.page[a] = c.pages[a];
        if (c.locks) for (var s in c.locks) for (var n in c.locks[s]) UI.locks[s + '/' + n] = !!Number(c.locks[s][n]);
    }
    loadPresetFile((c && c.presets_file) || 'defaut', true);
}
var initTask = new Task(function () { loadConfig(); }, this);
initTask.schedule(200);

function loadPresetFile(name, create) {
    name = cleanName(name);
    var path = presetPath(name);
    if (!path) { err('patch non enregistré : impossible d\'ouvrir les presets'); return; }
    var d = readJSON(path);
    if (!d) {
        if (!create && name !== 'defaut') { err('fichier de presets introuvable : sig_presets_' + name + '.json'); return; }
        d = { presets: {} };
        writeJSON(path, d);
    }
    if (!d.presets) d.presets = {};
    PS.file = name; PS.data = d; PS.current = null; PS.undo = null;
    saveConfigSoon();
    info('presets : sig_presets_' + name + '.json (' + Object.keys(d.presets).length + ')');
}

function presetFiles() {
    var list = [];
    try {
        var f = folder(), fo = new Folder(f + 'presets');
        fo.typelist = [];
        while (!fo.end) {
            var n = String(fo.filename);
            var m = n.match(/^sig_presets_([a-z0-9_\-]+)\.json$/);   // ignore les copies (« … copy.json »)
            if (m) list.push(m[1]);
            fo.next();
        }
        fo.close();
    } catch (e) { }
    if (list.indexOf(PS.file) < 0) list.push(PS.file);
    return list.sort();
}

function writePresets() { var p = presetPath(PS.file); if (p) writeJSON(p, PS.data); }

// ---------------------------------------------------------------- presets

function same(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a));
    if (typeof a === 'number' || typeof b === 'number') return Number(a) === Number(b) && String(a) !== '' && String(b) !== '';
    return String(a) === String(b);
}

function presetVal(p) {
    var e = PS.current ? PS.data.presets[PS.current] : null;
    if (!e || !e.values || !e.values[p.alias]) return undefined;
    return e.values[p.alias][p.name];
}
function isModified(p) { var v = presetVal(p); return v !== undefined && !same(p.val, v); }
function pageModified(s, page) { return s.list.some(function (p) { return p.page === page && isModified(p); }); }
function scriptModified(s) { return s.list.some(isModified); }

function curPage() { var s = SCH.scripts[UI.sel]; return s ? (UI.page[s.alias] || s.pages[0]) : ''; }

function savePreset(name, scope) {
    name = String(name).replace(/^\s+|\s+$/g, '');
    if (!name) { err('preset : nom manquant'); return; }
    if (isNumStr(name)) { err('un nom de preset ne peut pas être seulement un nombre (les nombres sont des numéros)'); return; }
    scope = scope || UI.saveScope;
    if (['page', 'script', 'all'].indexOf(scope) < 0) { err('preset : portée inconnue ' + scope + ' (page script all)'); return; }
    var s = SCH.scripts[UI.sel];
    if (scope !== 'all' && !s) { err('preset : aucun script affiché'); return; }
    var page = curPage(), vals = {}, n = 0;
    var add = function (p) {
        if (isPulse(p) || p.flags.indexOf('p') < 0) return;
        (vals[p.alias] = vals[p.alias] || {})[p.name] = p.val; n++;
    };
    if (scope === 'all') SCH.order.forEach(function (a) { SCH.scripts[a].list.forEach(add); });
    else s.list.forEach(function (p) { if (scope === 'script' || p.page === page) add(p); });
    if (!n) { err('preset : rien à sauver dans cette portée'); return; }
    var existed = !!PS.data.presets[name];
    var keepNum = existed ? PS.data.presets[name].num : undefined;     // remplacer un preset garde son numéro
    PS.data.presets[name] = { scope: scope, script: scope === 'all' ? '' : s.alias, page: scope === 'page' ? page : '',
                              hash: SCH.hash, date: new Date().toISOString().substring(0, 16).replace('T', ' '), values: vals };
    if (keepNum !== undefined) PS.data.presets[name].num = keepNum;
    writePresets();
    PS.current = name;
    info('preset « ' + name + ' » ' + (existed ? 'remplacé' : 'sauvé') + ' : ' + n + ' valeurs (' + scopeLabel(PS.data.presets[name]) + ')');
    outlet(2, 'saved', name, scope, n);
}

function scopeLabel(e) {
    if (e.scope === 'all') return 'tout';
    if (e.scope === 'script') return e.script;
    return e.script + ' · ' + e.page;
}

function recallPreset(name) {
    name = String(name);
    if (isNumStr(name)) {
        var byNum = presetByNum(Number(name));
        if (!byNum) { err('aucun preset ne porte le numéro ' + numStr(Number(name))); return; }
        name = byNum;
    }
    var e = PS.data.presets[name];
    if (!e) {
        var sug = closest(name, Object.keys(PS.data.presets));
        err('preset inconnu : ' + name + (sug ? ' ; voulais-tu ' + sug + ' ?' : '')); return;
    }
    var before = {};
    SCH.order.forEach(function (a) { before[a] = isMuted(SCH.scripts[a]); });
    var snap = {}, applied = 0, locked = 0, missing = [], sent = {};
    for (var a in e.values) {
        var s = SCH.scripts[a];
        if (!s) { missing.push(a); continue; }
        for (var n in e.values[a]) {
            var p = s.par[n];
            if (!p) { missing.push(a + '/' + n); continue; }
            if (isPulse(p) || p.flags.indexOf('p') < 0) continue;
            var v = e.values[a][n];
            if (UI.locks[keyOf(a, n)]) { if (!same(p.val, v)) locked++; continue; }
            if (same(p.val, v)) continue;
            var old = p.val, r = setVal(p, v, 'recall');
            if (r === true) { snap[keyOf(a, n)] = old; applied++; (sent[a] = sent[a] || {})[n] = p.val; }
        }
    }
    PS.undo = { name: name, snap: snap, prev: PS.current };
    PS.current = name;
    var cut = [], back = [];
    SCH.order.forEach(function (a) {
        var m = isMuted(SCH.scripts[a]);
        if (m && !before[a]) cut.push(a); else if (!m && before[a]) back.push(a);
    });
    var msg = 'preset « ' + name + ' » : ' + applied + ' valeur' + (applied > 1 ? 's' : '') + ' changée' + (applied > 1 ? 's' : '');
    if (locked) msg += ', ' + locked + ' verrouillée' + (locked > 1 ? 's' : '') + ' ignorée' + (locked > 1 ? 's' : '');
    if (missing.length) msg += ', absents : ' + missing.join(' ');
    if (cut.length) msg += ' ; coupés : ' + cut.join(', ');
    if (back.length) msg += ' ; rétablis : ' + back.join(', ');
    if (e.hash && SCH.hash && e.hash !== SCH.hash) msg += ' (les scripts ont changé depuis ce preset)';
    info(msg, missing.length > 0);
    outlet(2, 'recalled', name, applied, locked, missing.length);
    if (UI.verify && applied) PS.check = { name: name, sent: sent, t: now(), out: false, wait: 0, fixed: 0, n: 0 };
}

// contrôle après rappel : part quand la file d'envoi est vide ; sans réponse en 2 s, on le signale
function runCheck() {
    var c = PS.check;
    if (!c) return;
    var t = now();
    if (!c.out) {
        if (Object.keys(UI.pending).length || t - c.t < 150) return;
        for (var a in c.sent) {
            var names = Object.keys(c.sent[a]);
            for (var i = 0; i < names.length; i += 20) {
                var args = [a];
                names.slice(i, i + 20).forEach(function (n) { args.push(n, c.sent[a][n]); });
                toTD('/td/check', args);
                c.wait++;
            }
        }
        c.out = true; c.t = t;
    } else if (t - c.t > 2000) {
        info('preset « ' + c.name + ' » : contrôle sans réponse de TD', true);
        PS.check = null;
    }
}

function onChecked(a) {
    var c = PS.check;
    if (!c) return;
    c.fixed += Number(a[1]) || 0; c.n += Number(a[2]) || 0; c.wait--;
    if (c.wait > 0) return;
    if (c.fixed) info('preset « ' + c.name + ' » : ' + c.fixed + ' valeur' + (c.fixed > 1 ? 's rattrapées' : ' rattrapée') + ' par TD', true);
    else footer('PRESET « ' + c.name + ' » VÉRIFIÉ (' + c.n + ' VALEURS)');
    outlet(2, 'checked', c.name, c.fixed, c.n);
    PS.check = null;
}

// ---- numéros de preset (facultatifs, une décimale, uniques)
function isNumStr(s) { return /^\s*\d+(\.\d)?\s*$/.test(String(s)); }
function numStr(n) { return (Math.round(n * 10) % 10) ? n.toFixed(1) : String(Math.round(n)); }
function numOf(name) { var e = PS.data.presets[name]; return e && e.num !== undefined && e.num !== null && e.num !== '' ? Number(e.num) : null; }
function presetByNum(n) {
    for (var k in PS.data.presets) { var m = numOf(k); if (m !== null && Math.abs(m - n) < 0.01) return k; }
    return null;
}
function numbered() {   // noms des presets numérotés, par numéros croissants
    return Object.keys(PS.data.presets).filter(function (k) { return numOf(k) !== null; })
        .sort(function (a, b) { return numOf(a) - numOf(b); });
}
function setNumber(name, v) {
    if (!PS.data.presets[name]) { err('preset inconnu : ' + name); return; }
    var e = PS.data.presets[name];
    if (v === undefined || String(v) === '' || String(v).toLowerCase() === 'none') {
        delete e.num; writePresets(); info('preset « ' + name + ' » : sans numéro'); mgraphics.redraw(); return;
    }
    var n = Number(v);
    if (isNaN(n) || n <= 0 || Math.abs(n * 10 - Math.round(n * 10)) > 1e-6) { err('numéro invalide : ' + v + ' (nombre positif, une seule décimale)'); return; }
    n = Math.round(n * 10) / 10;
    var other = presetByNum(n);
    if (other && other !== name) { err('le numéro ' + numStr(n) + ' est déjà pris par « ' + other + ' »'); return; }
    e.num = n; writePresets();
    info('preset « ' + name + ' » : numéro ' + numStr(n));
    mgraphics.redraw();
}
function stepPreset(dir) {
    var cur = PS.current !== null ? numOf(PS.current) : null;
    if (cur === null) { footer('LE PRESET COURANT N\'A PAS DE NUMÉRO'); return; }
    var list = numbered(), i, target = null;
    if (dir > 0) { for (i = 0; i < list.length; i++) if (numOf(list[i]) > cur + 0.001) { target = list[i]; break; } }
    else { for (i = list.length - 1; i >= 0; i--) if (numOf(list[i]) < cur - 0.001) { target = list[i]; break; } }
    if (!target) { footer(dir > 0 ? 'FIN DE LA LISTE' : 'DÉBUT DE LA LISTE'); return; }
    recallPreset(target);
}
function firstPreset() { var l = numbered(); if (l.length) recallPreset(l[0]); else footer('AUCUN PRESET NUMÉROTÉ'); }
function nextName() {
    var cur = PS.current !== null ? numOf(PS.current) : null;
    if (cur === null) return null;
    var l = numbered();
    for (var i = 0; i < l.length; i++) if (numOf(l[i]) > cur + 0.001) return l[i];
    return null;
}
function labelOf(name) { var n = numOf(name); return (n !== null ? numStr(n) + ' · ' : '') + name; }

function undoRecall() {
    if (!PS.undo) { footer('RIEN À ANNULER'); return; }
    var n = 0;
    for (var k in PS.undo.snap) {
        var i = k.indexOf('/'), p = findPar(k.substring(0, i), k.substring(i + 1));
        if (p && setVal(p, PS.undo.snap[k], 'recall') === true) n++;
    }
    info('rappel de « ' + PS.undo.name + ' » annulé : ' + n + ' valeurs restaurées');
    PS.current = PS.undo.prev;
    PS.undo = null;
}

function deletePreset(name) {
    if (!PS.data.presets[name]) { err('preset inconnu : ' + name); return; }
    delete PS.data.presets[name];
    writePresets();
    if (PS.current === name) PS.current = null;
    info('preset « ' + name + ' » supprimé');
}

function renamePreset(oldn, newn) {
    newn = String(newn).replace(/^\s+|\s+$/g, '');
    if (isNumStr(newn)) { err('un nom de preset ne peut pas être seulement un nombre'); return; }
    if (!PS.data.presets[oldn]) { err('preset inconnu : ' + oldn); return; }
    if (!newn) { err('preset : nouveau nom manquant'); return; }
    if (PS.data.presets[newn]) { err('preset : « ' + newn + ' » existe déjà'); return; }
    var out = {};
    for (var k in PS.data.presets) out[k === oldn ? newn : k] = PS.data.presets[k];   // garde l'ordre (touches 1 à 9)
    PS.data.presets = out;
    writePresets();
    if (PS.current === oldn) PS.current = newn;
    info('preset « ' + oldn + ' » renommé « ' + newn + ' »');
}

function presetCmd(cmd, a) {
    var arg = a.map(String);
    if (cmd === 'save') savePreset(arg[0] || '', arg[1]);
    else if (cmd === 'recall') { if (arg.length) recallPreset(arg.join(' ')); else err('preset : nom manquant'); }
    else if (cmd === 'undo') undoRecall();
    else if (cmd === 'delete') deletePreset(arg.join(' '));
    else if (cmd === 'rename') renamePreset(arg[0], arg.slice(1).join(' '));
    else if (cmd === 'list') {
        sortedNames().forEach(function (k) { var n = numOf(k); outlet(2, 'preset_item', n === null ? '-' : n, k, PS.data.presets[k].scope); });
        outlet(2, 'presets_end', Object.keys(PS.data.presets).length);
    }
    else if (cmd === 'number') {
        if (arg.length < 2) { err('/preset/number <nom> <numéro|none>'); return; }
        setNumber(arg.slice(0, -1).join(' '), arg[arg.length - 1]);
    }
    else if (cmd === 'next') stepPreset(1);
    else if (cmd === 'prev') stepPreset(-1);
    else if (cmd === 'first') firstPreset();
    else if (cmd === 'file') loadPresetFile(arg[0] || 'defaut', true);
    else if (cmd === 'verify') { UI.verify = !!Number(arg[0]); saveConfigSoon(); mgraphics.redraw(); }
    else if (cmd === 'scope') {
        if (['page', 'script', 'all'].indexOf(arg[0]) < 0) { err('preset : portée inconnue ' + arg[0]); return; }
        UI.saveScope = arg[0]; saveConfigSoon(); mgraphics.redraw();
    }
    else err('preset : commande inconnue ' + cmd);
}

function concert(v) {
    UI.concert = !!Number(v);
    UI.edit = null; UI.drag = null; UI.menu = null;
    UI.cue = '';
    footer(UI.concert ? 'CONCERT : NUMÉRO + ENTRÉE · ESPACE/→ SUIVANT · ← PRÉCÉDENT · ÉCHAP ANNULE' : 'MODE ÉDITION');
    outlet(2, 'concert', UI.concert ? 1 : 0);
    mgraphics.redraw();
}

// saisie d'un nom (sauver, renommer, nouveau fichier)
function startNameEdit(mode, buf) {
    UI.edit = { kind: 'name', mode: mode, buf: buf || '' };
    footer(mode === 'file' ? 'NOM DU NOUVEAU FICHIER DE PRESETS, PUIS ENTRÉE' : 'NOM DU PRESET, PUIS ENTRÉE (ÉCHAP ANNULE)');
    mgraphics.redraw();
}

function typedName(code) {
    var e = UI.edit;
    if (code === 13 || code === 3) {
        UI.edit = null;
        if (e.mode === 'save') savePreset(e.buf, UI.saveScope);
        else if (e.mode === 'rename') renamePreset(PS.current, e.buf);
        else if (e.mode === 'file') loadPresetFile(e.buf, true);
    } else if (code === 27) { UI.edit = null; footer(''); }
    else if (code === 8 || code === 127) e.buf = e.buf.slice(0, -1);
    else if (code >= 32 && code < 127) e.buf += String.fromCharCode(code);
    mgraphics.redraw();
}

// presets numérotés (numéros croissants) puis les autres (ordre alphabétique)
function sortedNames() {
    var others = Object.keys(PS.data.presets).filter(function (k) { return numOf(k) === null; })
        .sort(function (a, b) { return a.toLowerCase() < b.toLowerCase() ? -1 : 1; });
    return numbered().concat(others);
}

// tous les presets du fichier, en colonnes alignées (numéro, nom, script, page) ;
// ceux qui ne concernent pas la page affichée sont en plus sombre
function pad(s, n) { s = String(s); while (s.length < n) s += ' '; return s; }
function presetItems() {
    var s = UI.sel, page = curPage(), names = sortedNames(), wn = 4, ws = 4, out = [];
    names.forEach(function (n) {
        var e = PS.data.presets[n];
        wn = Math.max(wn, n.length);
        ws = Math.max(ws, e.scope === 'all' ? 4 : e.script.length);
    });
    names.forEach(function (n) {
        var e = PS.data.presets[n], m = numOf(n);
        var here = e.scope === 'all' || (e.script === s && (e.scope === 'script' || e.page === page));
        var col3 = e.scope === 'all' ? 'tout' : e.script, col4 = e.scope === 'page' ? e.page : (e.scope === 'script' ? '(script)' : '');
        out.push({ label: pad(m !== null ? numStr(m) : '·', 6) + pad(n, wn + 1) + '· ' + pad(col3, ws + 1) + (col4 ? '· ' + col4 : ''),
                   value: n, dim: !here });
    });
    return out;
}

function stripClick(h) {
    var t = h.type;
    if (t === 'ps_menu') {
        var it = presetItems();
        if (!it.length) { footer('AUCUN PRESET DANS CE FICHIER : SAUVER POUR EN CRÉER UN'); return; }
        openMenu('preset', it, PS.current, h);
    }
    else if (t === 'ps_save') { if (!UI.concert) startNameEdit('save', PS.current || ''); }
    else if (t === 'ps_scope') { if (!UI.concert) { UI.saveScope = h.scope; saveConfigSoon(); } }
    else if (t === 'ps_undo') undoRecall();
    else if (t === 'ps_rename') { if (!UI.concert && PS.current) startNameEdit('rename', PS.current); }
    else if (t === 'ps_delete') {
        if (UI.concert || !PS.current) return;
        if (PS.confirmDel > now()) { PS.confirmDel = 0; deletePreset(PS.current); }
        else { PS.confirmDel = now() + 3000; footer('CLIQUER ENCORE SUR SUPPR. POUR EFFACER « ' + PS.current + ' »', true); }
    }
    else if (t === 'ps_file') {
        if (UI.concert) return;
        var items = presetFiles().map(function (f) { return { label: f, value: f }; });
        items.push({ label: '+ NOUVEAU FICHIER…', value: '__new', dim: true });
        openMenu('file', items, PS.file, h);
    }
    else if (t === 'ps_concert') concert(UI.concert ? 0 : 1);
    else if (t === 'ps_num') { if (PS.current === null) footer('RAPPELER OU SAUVER UN PRESET, PUIS DOUBLE-CLIC POUR LUI DONNER UN NUMÉRO'); }
    else if (t === 'ps_verify') { UI.verify = !UI.verify; saveConfigSoon(); footer(UI.verify ? 'CONTRÔLE APRÈS RAPPEL : ACTIF' : 'CONTRÔLE APRÈS RAPPEL : COUPÉ'); }
}

function button(g, x, y, w, h, label, type, on, enabled, extra) {
    var th = T(), pitch = 1.4;
    if (on) { g.set_source_rgba(th.on[0], th.on[1], th.on[2], 1); g.rectangle(x, y, w, h); g.fill(); }
    else frame(g, x, y, w, h, enabled === false ? th.frame : th.mid);
    dmText(g, label, x + (w - dmCols(label) * pitch) / 2, y + (h - 7 * pitch) / 2, pitch,
           on ? th.bg : (enabled === false ? th.frame : th.on));
    var hit = { x: x, y: y, w: w, h: h, type: type };
    if (extra) for (var k in extra) hit[k] = extra[k];
    UI.hits.push(hit);
    return x + w + 6;
}

function drawStrip(g, x, y, w, h) {
    var th = T(), by = y + 7, bh = h - 12, px = x + 10;
    g.set_source_rgba(th.frame[0], th.frame[1], th.frame[2], 0.18); g.rectangle(x, y, w, h); g.fill();
    dmText(g, 'PRESET', px, by + (bh - 9.8) / 2, 1.4, th.mid);
    px += 52;
    // numéro du preset courant (double-clic pour le changer)
    var nw = 46, numEdit = UI.edit && UI.edit.kind === 'num';
    frame(g, px, by, nw, bh, numEdit ? th.on : th.frame, numEdit ? 1.5 : 1);
    var ns = numEdit ? UI.edit.buf + '_' : (PS.current !== null && numOf(PS.current) !== null ? numStr(numOf(PS.current)) : 'N°');
    dmText(g, ns, px + 6, by + (bh - 11.2) / 2, 1.6, (numEdit || ns !== 'N°') ? th.on : th.frame, nw - 10);
    UI.hits.push({ x: px, y: by, w: nw, h: bh, type: 'ps_num' });
    px += nw + 6;
    // nom du preset (ou saisie)
    var mw = Math.min(240, w * 0.19), naming = UI.edit && UI.edit.kind === 'name';
    frame(g, px, by, mw, bh, naming ? th.on : th.mid, naming ? 1.5 : 1);
    var shown = naming ? UI.edit.buf + '_' : (PS.current || '—');
    dmText(g, shown, px + 8, by + (bh - 11.2) / 2, 1.6, th.on, mw - 26);
    if (!naming) dmText(g, '▸', px + mw - 13, by + (bh - 9.8) / 2, 1.4, th.mid);
    UI.hits.push({ x: px, y: by, w: mw, h: bh, type: naming ? 'namebox' : 'ps_menu' });
    px += mw + 8;
    var ed = !UI.concert;
    px = button(g, px, by, 70, bh, 'SAUVER', 'ps_save', false, ed);
    ['page', 'script', 'all'].forEach(function (sc) {
        px = button(g, px - 4, by, 58, bh, sc === 'all' ? 'TOUT' : sc.toUpperCase(), 'ps_scope', UI.saveScope === sc, ed, { scope: sc });
    });
    px += 6;
    px = button(g, px, by, 76, bh, 'ANNULER', 'ps_undo', false, !!PS.undo);
    px = button(g, px, by, 84, bh, 'RENOMMER', 'ps_rename', false, ed && !!PS.current);
    px = button(g, px, by, 62, bh, 'SUPPR.', 'ps_delete', PS.confirmDel > now(), ed && !!PS.current);
    px = button(g, px + 6, by, 60, bh, 'VÉRIF.', 'ps_verify', UI.verify, true);
    // à droite : concert (le fichier de presets est dans la barre du bas)
    var cw = 84;
    button(g, w - 10 - cw, by, cw, bh, 'CONCERT', 'ps_concert', UI.concert, true);
}

// ---------------------------------------------------------------- dessin

var L = {};   // mise en page calculée au dernier dessin

function paint() {
    var g = mgraphics, sz = g.size, W = sz[0], H = sz[1], th = T();
    UI.hits = [];
    g.set_source_rgba(th.bg[0], th.bg[1], th.bg[2], 1);
    g.rectangle(0, 0, W, H); g.fill();

    var HEAD = 34, FOOT = 24, STRIP = 36, LISTW = Math.max(150, Math.min(220, W * 0.24)), PAD = 8;
    L = { W: W, H: H, HEAD: HEAD, FOOT: FOOT, LISTW: LISTW };
    var bodyH = H - HEAD - FOOT - STRIP - 2 * PAD;

    drawHeader(g, W, HEAD);
    drawList(g, PAD, HEAD + PAD, LISTW - PAD, bodyH);
    drawScript(g, LISTW + PAD, HEAD + PAD, W - LISTW - 2 * PAD, bodyH);
    drawStrip(g, 0, H - FOOT - STRIP, W, STRIP);
    drawFooter(g, 0, H - FOOT, W, FOOT);
    if (UI.menu) drawMenu(g);
}

function frame(g, x, y, w, h, col, lw) {
    g.set_source_rgba(col[0], col[1], col[2], 1);
    g.set_line_width(lw || 1);
    g.rectangle(x + 0.5, y + 0.5, w - 1, h - 1);
    g.stroke();
}

function drawHeader(g, W, h) {
    var th = T();
    g.set_source_rgba(th.frame[0], th.frame[1], th.frame[2], 0.35);
    g.rectangle(0, 0, W, h); g.fill();
    if (UI.concert) {
        g.set_source_rgba(th.on[0], th.on[1], th.on[2], 1); g.rectangle(8, 5, 96, h - 10); g.fill();
        dmText(g, 'CONCERT', 16, 10, 2.0, th.bg);
        var cur = PS.current ? labelOf(PS.current) : '—', nx = nextName();
        var cw = dmText(g, cur, 118, 7, 2.8, th.on, W * 0.42);
        if (UI.cue) dmText(g, 'N° ' + UI.cue + '_', 130 + cw, 7, 2.8, th.alt);
        else if (nx) dmText(g, '→ ' + labelOf(nx), 130 + cw, 10, 2.0, th.mid, W * 0.62 - cw - 140);
    } else dmText(g, 'SIGNATURE · TD PARAMS', 12, 10, 2.0, th.on);
    // voyant de connexion
    var c = UI.connected, lx = W - 18, ly = h / 2;
    g.set_source_rgba((c ? GREEN : RED)[0], (c ? GREEN : RED)[1], (c ? GREEN : RED)[2], 1);
    g.arc(lx, ly, 5, 0, Math.PI * 2); g.fill();
    var np = 0;
    for (var i = 0; i < SCH.order.length; i++) np += SCH.scripts[SCH.order[i]].list.length;
    var bw = 64, bx = lx - 14 - bw;
    button(g, bx, 7, bw, h - 14, 'RELIRE', 'relire', false, true);
    var ok = UI.schemaOk && !BUILD;
    var txt = c ? ('TD ' + UI.tdVersion + ' · ' + SCH.order.length + ' SCRIPTS · ' + np + ' PARAM. · ' + (BUILD ? 'RÉCEPTION…' : (ok ? 'OK' : 'INCOMPLET'))) : 'TD ABSENT';
    var tw = dmCols(txt) * 1.4;
    dmText(g, txt, bx - 10 - tw, 12, 1.4, !c || (!ok && !BUILD) ? RED : th.mid);
}

function scriptState(s) {
    return { muted: isMuted(s), bypass: s.bypass, empty: !s.list.length };
}

function drawList(g, x, y, w, h) {
    var th = T(), n = SCH.order.length;
    if (!n) { dmText(g, 'AUCUN SCRIPT', x + 6, y + 8, 1.5, th.mid); return; }
    var rh = Math.max(16, Math.min(30, h / n));
    for (var i = 0; i < n; i++) {
        var al = SCH.order[i], s = SCH.scripts[al], st = scriptState(s), ry = y + i * rh, sel = (al === UI.sel);
        if (sel) { g.set_source_rgba(th.on[0], th.on[1], th.on[2], 0.14); g.rectangle(x, ry + 1, w, rh - 2); g.fill(); }
        if (sel) { g.set_source_rgba(th.on[0], th.on[1], th.on[2], 1); g.rectangle(x, ry + 1, 3, rh - 2); g.fill(); }
        if (scriptModified(s)) { g.set_source_rgba(th.alt[0], th.alt[1], th.alt[2], 1); g.rectangle(x + w - 4, ry + 4, 3, rh - 8); g.fill(); }
        // petit voyant : allumé = envoie ; éteint = muet ; rouge = bypass
        var lc = st.bypass ? RED : th.on;
        g.set_source_rgba(lc[0], lc[1], lc[2], st.muted || st.empty ? 0.18 : 1);
        g.rectangle(x + 9, ry + rh / 2 - 3, 6, 6); g.fill();
        var pitch = Math.min(1.9, (rh - 6) / 9);
        var col = st.empty ? th.frame : (st.muted ? th.mid : th.on);
        var tag = st.bypass ? ' BYP' : (st.muted ? ' MUET' : '');
        dmText(g, al + tag, x + 22, ry + (rh - 7 * pitch) / 2, pitch, col, w - 28, sel ? 1 : 0.85);
        UI.hits.push({ x: x, y: ry, w: w, h: rh, type: 'script', alias: al });
        if (sendToggles(s).length) UI.hits.push({ x: x, y: ry, w: 22, h: rh, type: 'mute', alias: al });
    }
}

function drawScript(g, x, y, w, h) {
    var th = T();
    var s = UI.sel ? SCH.scripts[UI.sel] : null;
    if (!s) { dmText(g, UI.connected ? 'EN ATTENTE DU SCHÉMA…' : 'LANCER LE PONT DANS TOUCHDESIGNER', x + 10, y + 12, 2, th.mid); return; }
    frame(g, x, y, w, h, th.frame);
    if (!s.list.length) {
        dmText(g, s.alias + ' · AUCUN PARAMÈTRE EXPOSÉ', x + 14, y + 16, 2, th.mid, w - 28);
        dmText(g, s.op, x + 14, y + 40, 1.5, th.frame, w - 28);
        return;
    }
    // onglets des pages
    var pages = s.pages, cur = UI.page[s.alias];
    if (pages.indexOf(cur) < 0) cur = UI.page[s.alias] = pages[0];
    var TAB = 26, tx = x + 6;
    for (var i = 0; i < pages.length; i++) {
        var lab = pages[i], tw = dmCols(lab) * 1.6 + 18, on = lab === cur;
        if (on) { g.set_source_rgba(th.on[0], th.on[1], th.on[2], 1); g.rectangle(tx, y + 4, tw, TAB - 6); g.fill(); }
        else frame(g, tx, y + 4, tw, TAB - 6, th.frame);
        dmText(g, lab, tx + 9, y + 4 + (TAB - 6 - 11.2) / 2, 1.6, on ? th.bg : th.mid);
        if (pageModified(s, lab)) { g.set_source_rgba(th.alt[0], th.alt[1], th.alt[2], 1); g.rectangle(tx + 2, y + TAB - 4, tw - 4, 2); g.fill(); }
        UI.hits.push({ x: tx, y: y + 4, w: tw, h: TAB - 6, type: 'page', page: lab });
        tx += tw + 6;
    }
    // lignes des paramètres
    var rows = s.list.filter(function (p) { return p.page === cur; });
    var top = y + TAB + 8, avail = h - TAB - 14;
    var rh = Math.max(18, Math.min(40, avail / Math.max(1, rows.length)));
    for (var r = 0; r < rows.length; r++) drawRow(g, rows[r], x + 8, top + r * rh, w - 16, rh);
}

function drawRow(g, p, x, y, w, h) {
    var th = T(), k = keyOf(p.alias, p.name), locked = !!UI.locks[k];
    var LOCKW = 16, VALW = Math.min(130, w * 0.2), LABW = Math.min(w * 0.38, 330);
    var cx = x + LABW + 10, cw = w - LABW - VALW - LOCKW - 24;
    var mid = y + h / 2, pitch = Math.min(1.8, (h - 6) / 10);
    // repère du survol de saisie
    var editing = UI.edit && UI.edit.key === k;
    // repère « diffère du preset »
    if (isModified(p)) { g.set_source_rgba(th.alt[0], th.alt[1], th.alt[2], 1); g.rectangle(x - 6, y + 3, 3, h - 6); g.fill(); }
    // libellé
    dmText(g, p.label, x, mid - 3.5 * pitch, pitch, th.on, LABW, 0.92);
    // cadenas (pas pour les boutons)
    var lx = x + w - LOCKW;
    if (!isPulse(p)) {
        drawLock(g, lx, mid - 6, locked);
        UI.hits.push({ x: lx - 2, y: y, w: LOCKW + 4, h: h, type: 'lock', p: p });
    }

    var ch = Math.min(h - 8, 20);
    if (isNum(p)) {
        // barre de LED segmentée
        var n = Math.max(10, Math.floor(cw / 7)), segw = cw / n, f = (Number(p.val) - p.min) / (p.max - p.min);
        f = Math.max(0, Math.min(1, f));
        var lit = Math.round(f * n), by = mid - ch / 2;
        g.set_source_rgba(th.on[0], th.on[1], th.on[2], th.ghost * 1.4);
        for (var i = lit; i < n; i++) g.rectangle(cx + i * segw, by, segw - 2, ch);
        g.fill();
        var rb = new Rec();
        for (var j = 0; j < lit; j++) rb.rectangle(cx + j * segw, by, segw - 2, ch);
        paintLit(g, rb.r, th.on, 1);
        // repère de la valeur par défaut
        var fd = Math.max(0, Math.min(1, (Number(p.def) - p.min) / (p.max - p.min)));
        g.set_source_rgba(th.on[0], th.on[1], th.on[2], 0.55);
        g.rectangle(cx + fd * cw - 1, by - 3, 2, 2); g.rectangle(cx + fd * cw - 1, by + ch + 1, 2, 2); g.fill();
        UI.hits.push({ x: cx, y: y, w: cw, h: h, type: 'bar', p: p, x0: cx, w0: cw });
        drawValue(g, p, x + w - LOCKW - 8 - VALW, mid, VALW, Math.min(h - 10, 18), editing);
    } else if (p.style === 'Toggle') {
        var on = !!Number(p.val);
        g.set_source_rgba(th.on[0], th.on[1], th.on[2], on ? 1 : th.ghost * 1.6);
        g.arc(cx + 9, mid, 7, 0, Math.PI * 2); g.fill();
        if (on) { g.set_source_rgba(th.on[0], th.on[1], th.on[2], 0.25 + 0.05 * UI.glow); g.arc(cx + 9, mid, 11 + 1.5 * UI.glow, 0, Math.PI * 2); g.fill(); }
        dmText(g, on ? 'ON' : 'OFF', cx + 26, mid - 3.5 * pitch, pitch, on ? th.on : th.mid);
        UI.hits.push({ x: cx, y: y, w: Math.max(60, cw * 0.4), h: h, type: 'toggle', p: p });
    } else if (p.style === 'Menu' || p.style === 'StrMenu') {
        var mw = Math.min(cw + VALW + 8, 360);
        frame(g, cx, mid - ch / 2, mw, ch, th.mid);
        dmText(g, '◂', cx + 5, mid - 3.5 * pitch, pitch, th.mid);
        dmText(g, menuLabel(p, p.val), cx + 18, mid - 3.5 * pitch, pitch, th.on, mw - 36);
        dmText(g, '▸', cx + mw - 13, mid - 3.5 * pitch, pitch, th.mid);
        UI.hits.push({ x: cx, y: mid - ch / 2, w: mw, h: ch, type: 'menu', p: p });
    } else if (p.style === 'Str') {
        var sw = Math.min(cw + VALW + 8, 420);
        frame(g, cx, mid - ch / 2, sw, ch, th.frame);
        var txt = editing ? UI.edit.buf + '_' : String(p.val);
        dmText(g, txt, cx + 6, mid - 3.5 * pitch, pitch, editing ? th.on : (locked ? th.mid : th.on), sw - 12);
        UI.hits.push({ x: cx, y: mid - ch / 2, w: sw, h: ch, type: 'str', p: p });
    } else if (isPulse(p)) {
        var fl = (UI.flash[k] || 0) > now(), bw = Math.min(cw * 0.5, 180);
        if (fl) { g.set_source_rgba(th.on[0], th.on[1], th.on[2], 1); g.rectangle(cx, mid - ch / 2, bw, ch); g.fill(); }
        else frame(g, cx, mid - ch / 2, bw, ch, th.on, 1.5);
        dmText(g, 'APPUYER', cx + (bw - dmCols('APPUYER') * pitch) / 2, mid - 3.5 * pitch, pitch, fl ? th.bg : th.on);
        UI.hits.push({ x: cx, y: mid - ch / 2, w: bw, h: ch, type: 'pulse', p: p });
    }
}

function drawValue(g, p, x, mid, w, h, editing) {
    var th = T();
    if (editing) { g.set_source_rgba(th.on[0], th.on[1], th.on[2], 0.12); g.rectangle(x - 4, mid - h / 2 - 4, w + 8, h + 8); g.fill(); }
    if (editing || !segNumber(g, p, x, mid - h / 2, w, h))
        segText(g, editing ? (UI.edit.buf === '' ? '_' : UI.edit.buf) : fmt(p, p.val), x, mid - h / 2, w, h, th.on, 7);
    UI.hits.push({ x: x - 4, y: mid - h / 2 - 4, w: w + 8, h: h + 8, type: 'value', p: p });
}

function drawLock(g, x, y, locked) {
    var th = T(), c = locked ? th.on : th.frame;
    g.set_source_rgba(c[0], c[1], c[2], locked ? 1 : 0.8);
    g.rectangle(x + 2, y + 5, 10, 8); g.fill();
    g.set_line_width(1.6);
    g.move_to(x + 4, y + 5); g.line_to(x + 4, y + 2); g.line_to(x + 10, y + 2); g.line_to(x + 10, locked ? y + 5 : y + 3);
    g.stroke();
}

function drawFooter(g, x, y, w, h) {
    var th = T();
    g.set_source_rgba(th.frame[0], th.frame[1], th.frame[2], 0.25);
    g.rectangle(x, y, w, h); g.fill();
    // à droite : version de l'interface, puis le fichier de presets (clic = changer de fichier)
    var vs = 'UI ' + VERSION, vw = dmCols(vs) * 1.4, vx = w - 10 - vw;
    dmText(g, vs, vx, y + 7, 1.4, th.frame);
    var fl = 'FICHIER ' + PS.file + ' ▸', fw = Math.min(240, dmCols(fl) * 1.4 + 18), fx = vx - 12 - fw;
    frame(g, fx, y + 3, fw, h - 6, th.frame);
    dmText(g, fl, fx + 9, y + 7, 1.4, UI.concert ? th.frame : th.mid, fw - 18);
    UI.hits.push({ x: fx, y: y + 3, w: fw, h: h - 6, type: 'ps_file' });
    if (UI.footer.text) dmText(g, UI.footer.text, x + 12, y + 7, 1.4, UI.footer.err ? RED : th.mid, fx - 24);
}

// la largeur du menu suit le plus long libellé (rien n'est coupé), dans la limite de la fenêtre
function openMenu(kind, items, cur, h, p) {
    var need = 0;
    for (var i = 0; i < items.length; i++) need = Math.max(need, dmCols(items[i].label) * 1.4 + 24);
    var w = Math.min(Math.max(h.w, 200, need), (L.W || 900) - 8);
    var x = Math.max(4, Math.min(h.x, (L.W || 900) - 4 - w));
    UI.menu = { kind: kind, items: items, cur: cur, x: x, y: h.y, w: w, h: h.h, p: p };
}

function drawMenu(g) {
    var th = T(), m = UI.menu, ih = 20;
    var n = Math.min(m.items.length, Math.floor((L.H - 12) / ih));
    if (!n) { UI.menu = null; return; }
    var hgt = n * ih + 6, y = m.y + m.h + 2;
    if (y + hgt > L.H - 4) y = Math.max(4, m.y - hgt - 2);
    g.set_source_rgba(th.bg[0], th.bg[1], th.bg[2], 1); g.rectangle(m.x, y, m.w, hgt); g.fill();
    frame(g, m.x, y, m.w, hgt, th.on, 1.5);
    for (var i = 0; i < n; i++) {
        var iy = y + 3 + i * ih, it = m.items[i], cur = it.value === m.cur;
        if (cur) { g.set_source_rgba(th.on[0], th.on[1], th.on[2], 1); g.rectangle(m.x + 2, iy, m.w - 4, ih); g.fill(); }
        dmText(g, it.label, m.x + 10, iy + 6, 1.4, cur ? th.bg : (it.dim ? th.mid : th.on), m.w - 20, it.dim && !cur ? 0.7 : 1);
        UI.hits.push({ x: m.x, y: iy, w: m.w, h: ih, type: 'menuitem', idx: i });
    }
}

// ---------------------------------------------------------------- souris

function hitAt(x, y) {
    for (var i = UI.hits.length - 1; i >= 0; i--) {
        var h = UI.hits[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
}

function quant(p, v) {
    var q = Math.pow(10, decimals(p) + (p.style === 'Int' ? 0 : 1));   // un chiffre de plus que l'affichage
    return Math.round(v * q) / q;
}

function barValue(h, x) {
    var p = h.p, f = Math.max(0, Math.min(1, (x - h.x0) / h.w0));
    return quant(p, p.min + f * (p.max - p.min));
}

function onclick(x, y, but, cmd, shift, capslock, option, ctrl) {
    var h = hitAt(x, y);
    if (UI.menu) {
        var m = UI.menu;
        UI.menu = null;
        if (h && h.type === 'menuitem') {
            var it = m.items[h.idx];
            if (m.kind === 'param') setVal(m.p, it.value, 'ui');
            else if (m.kind === 'preset') recallPreset(it.value);
            else if (m.kind === 'file') {
                if (it.value === '__new') startNameEdit('file', '');
                else loadPresetFile(it.value, false);
            }
        }
        mgraphics.redraw(); return;
    }
    if (UI.edit && UI.edit.kind === 'name' && !(h && h.type === 'namebox')) UI.edit = null;
    if (UI.edit && UI.edit.kind === 'num' && !(h && h.type === 'ps_num')) UI.edit = null;
    if (h && h.type === 'relire') { relire(); mgraphics.redraw(); return; }
    if (h && h.type && h.type.indexOf('ps_') === 0) { stripClick(h); mgraphics.redraw(); return; }
    if (UI.concert && h && ['bar', 'toggle', 'menu', 'pulse', 'lock', 'mute', 'value', 'str'].indexOf(h.type) >= 0) {
        footer('MODE CONCERT : RÉGLAGES BLOQUÉS À LA SOURIS', true); mgraphics.redraw(); return;
    }
    if (UI.edit && !(h && (h.type === 'value' || h.type === 'str') && h.p === UI.edit.p)) UI.edit = null;
    if (!h) { mgraphics.redraw(); return; }
    var p = h.p;
    if (h.type === 'script') { UI.sel = h.alias; saveConfigSoon(); }
    else if (h.type === 'mute') { var sm = SCH.scripts[h.alias]; setMute(sm, isMuted(sm) ? 0 : 1); }
    else if (h.type === 'page') { UI.page[UI.sel] = h.page; saveConfigSoon(); }
    else if (h.type === 'lock') {
        var k = keyOf(p.alias, p.name); UI.locks[k] = !UI.locks[k]; saveConfigSoon();
        footer(k + (UI.locks[k] ? ' VERROUILLÉ' : ' DÉVERROUILLÉ'));
    }
    else if (option && p && !isPulse(p)) { setVal(p, p.def, 'ui'); }
    else if (h.type === 'bar') {
        var k2 = keyOf(p.alias, p.name);
        if (UI.locks[k2]) { setVal(p, p.val, 'ui'); mgraphics.redraw(); return; }
        delete UI.ramps[k2];
        UI.drag = { key: k2, p: p, h: h, x0: x, v0: Number(p.val), fine: !!shift };
        if (!shift) setVal(p, barValue(h, x), 'ui');
    }
    else if (h.type === 'toggle') { setVal(p, Number(p.val) ? 0 : 1, 'ui'); }
    else if (h.type === 'menu') {
        openMenu('param', p.menu.map(function (m, i) { return { label: p.menuLabels[i] || m, value: m }; }), String(p.val), h, p);
    }
    else if (h.type === 'pulse') { pulse(p, 'ui'); }
    mgraphics.redraw();
}

function ondrag(x, y, but, cmd, shift, capslock, option, ctrl) {
    var d = UI.drag;
    if (!d) return;
    if (!but) {          // relâchement
        UI.holdUntil[d.key] = now() + HOLD_MS;
        UI.drag = null;
        flushPending();
        return;
    }
    var v;
    if (shift || d.fine) {
        if (!d.fine) { d.fine = true; d.x0 = x; d.v0 = Number(d.p.val); }
        v = d.v0 + (x - d.x0) / d.h.w0 * (d.p.max - d.p.min) * 0.1;
    } else {
        v = barValue(d.h, x);
    }
    v = quant(d.p, Math.max(d.p.min, Math.min(d.p.max, v)));
    setVal(d.p, v, 'ui');
}

function ondblclick(x, y, but, cmd, shift, capslock, option, ctrl) {
    var h = hitAt(x, y);
    if (h && h.type === 'ps_num') {
        if (UI.concert || PS.current === null) return;
        var cn = numOf(PS.current);
        UI.edit = { kind: 'num', name: PS.current, buf: cn !== null ? numStr(cn) : '' };
        footer('NUMÉRO DE « ' + PS.current + ' » : CHIFFRES, ENTRÉE (VIDE = SANS NUMÉRO)');
        mgraphics.redraw(); return;
    }
    if (h && (h.type === 'value' || h.type === 'str')) {
        UI.drag = null;
        if (UI.concert) { footer('MODE CONCERT : RÉGLAGES BLOQUÉS À LA SOURIS', true); return; }
        if (UI.locks[keyOf(h.p.alias, h.p.name)]) { footer(keyOf(h.p.alias, h.p.name) + ' EST VERROUILLÉ (CLIQUER SUR LE CADENAS)', true); return; }
        UI.edit = { key: keyOf(h.p.alias, h.p.name), p: h.p, buf: h.type === 'str' ? String(h.p.val) : '' };
        footer('SAISIE : ENTRÉE VALIDE, ÉCHAP ANNULE');
        mgraphics.redraw();
    }
}

function onresize(w, h) { mgraphics.redraw(); }

// les fonctions internes ne sont pas des messages Max
[now, T, normText, dmCols, dmText, segPath, segText, isNum, isPulse, keyOf, findPar, decimals, fmt, menuLabel,
 parsePar, onSchema, firstWithPars, setVal, fmtShow, pulse, toTD, flushPending, stepRamps, footer, info, err, lev,
 closest, fromTD, control, dumpAll, infoOut, frame, drawHeader, scriptState, drawList, drawScript, drawRow,
 drawValue, drawLock, drawFooter, drawMenu, hitAt, quant, barValue, setMute, sendToggles, isMuted,
 folder, fileExists, readJSON, writeJSON, cleanName, presetPath, saveConfig, saveConfigSoon, loadConfig, loadPresetFile,
 presetFiles, writePresets, same, presetVal, isModified, pageModified, scriptModified, curPage, savePreset, scopeLabel,
 recallPreset, undoRecall, deletePreset, renamePreset, presetCmd, startNameEdit, typedName, presetItems, stripClick,
 button, drawStrip, openMenu, schemaFailed, runCheck, onChecked, pad,
 paintLit, segNumber, isNumStr, numStr, numOf, presetByNum, numbered, setNumber, stepPreset, firstPreset, nextName,
 labelOf, sortedNames, Rec].forEach(function (f) { f.local = 1; });
