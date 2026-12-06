// unistroke.js — jsui pour Max (compatible js / v8ui, syntaxe ES5)
// Dessin continu a la souris (ou points externes), reechantillonnage de la
// trajectoire, normalisation, reconnaissance $1 Unistroke (Wobbrock et al. 2007)
// et sortie d'un vecteur de N*2 valeurs pour fluid.mlpclassifier~.
//
// Messages :
//   learn <nom>        ajoute le dernier trace comme modele de la classe <nom>
//   forget <nom>       supprime tous les modeles de <nom>
//   undo               retire le dernier modele appris
//   clear              supprime tous les modeles
//   erase              efface l'affichage
//   rotate 0|1         invariance a la rotation (defaut 0 : le sens/orientation compte)
//   npoints <n>        nombre de points du reechantillonnage (defaut 32 -> 64 valeurs)
//   autorecognize 0|1  reconnaissance $1 automatique en fin de trace (defaut 1)
//   reject <s>         score minimal (0..1) ; en dessous -> "unknown" (defaut 0 = jamais)
//   minmargin <m>      ecart minimal entre 1er et 2e ; en dessous -> "ambiguous" (defaut 0)
//   dump               liste les modeles par classe (outlet 2)
//   info               reglages principaux sur la sortie 2
//   params             imprime tous les reglages dans la fenetre Max
//   bang               ressort le dernier vecteur et relance la reconnaissance
//   savedict <nom>     sauve les modeles dans le dict <nom>
//   loaddict <nom>     charge les modeles depuis le dict <nom>
//   begin / point x y / end   trace externe (x y entre 0 et 1, y vers le bas, MediaPipe brut)
//   view cx cy r / mbegin / mpoint x y / mstroke n x1 y1 ...
//                      trace externe en coordonnees "math" (y vers le haut, TouchDesigner draw_stroke)
//   dumpdataset [k]    sort chaque modele (+ k variantes) pour entrainer un MLP (outlet 3)
//   augmentparams <angle deg> <echelle> <bruit> <coupe>
//                      variations des exemples generes (defaut 8 0.1 0.01 0.05)
//
// Sorties :
//   0 : liste de N*2 valeurs (x0 y0 x1 y1 ...) normalisees -> fluid.list2buf
//   1 : <nom> <score 0..1>   (nom = "unknown" ou "ambiguous" selon les seuils, "none 0" sans modele)
//   2 : infos
//   3 : details et donnees :
//         top <nom1> <score1> <nom2> <score2> <nom3> <score3>
//         margin <ecart entre 1er et 2e>
//         example <id> <classe> <N*2 valeurs>      (apres dumpdataset)
//         dataset <nombre d'exemples>              (fin de dumpdataset)

autowatch = 1;
inlets = 1;
outlets = 4;
setinletassist(0, "messages : learn <nom>, clear, rotate 0/1, npoints n, reject s, mstroke ...");
setoutletassist(0, "vecteur normalise (N*2 valeurs) pour FluCoMa");
setoutletassist(1, "reconnaissance $1 : nom score");
setoutletassist(2, "infos");
setoutletassist(3, "top 3, margin, example (dumpdataset)");

mgraphics.init();
mgraphics.relative_coords = 0;
mgraphics.autofill = 0;

var N = 32;
var rotationInvariant = 0;
var autoRecognize = 1;
var MIN_POINTS = 5;
var rejectScore = 0;     // 0 = pas de rejet
var minMargin = 0;       // 0 = pas de test d'ambiguite

var raw = [];        // trace en cours, coordonnees math (y vers le haut)
var disp = [];       // trace en cours, coordonnees d'affichage
var lastRaw = null;
var lastNorm = null;
var templates = [];  // {name, raw, pts}
var lastResult = "";
var lastTop = [];    // [{name, score}, ...] trie, une entree par classe

var augAngle = 8, augScale = 0.1, augNoise = 0.01, augTrim = 0.05;

var PHI = 0.5 * (-1 + Math.sqrt(5));
var ANGLE_RANGE = 45 * Math.PI / 180;
var ANGLE_PREC = 2 * Math.PI / 180;
var HALF_DIAG = 0.5 * Math.sqrt(2);

// ---------- geometrie ----------

function dist(a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1];
    return Math.sqrt(dx * dx + dy * dy);
}

function pathLength(pts) {
    var d = 0;
    for (var i = 1; i < pts.length; i++) d += dist(pts[i - 1], pts[i]);
    return d;
}

function centroid(pts) {
    var x = 0, y = 0;
    for (var i = 0; i < pts.length; i++) { x += pts[i][0]; y += pts[i][1]; }
    return [x / pts.length, y / pts.length];
}

// reechantillonnage a pas constant le long de la courbe (independant de la vitesse)
function resample(points, n) {
    var L = pathLength(points);
    if (L <= 1e-9) return null;
    var I = L / (n - 1);
    var D = 0;
    var src = [];
    for (var k = 0; k < points.length; k++) src.push([points[k][0], points[k][1]]);
    var out = [[src[0][0], src[0][1]]];
    for (var i = 1; i < src.length; i++) {
        var d = dist(src[i - 1], src[i]);
        if (d > 0 && D + d >= I) {
            var t = (I - D) / d;
            var q = [src[i - 1][0] + t * (src[i][0] - src[i - 1][0]),
                     src[i - 1][1] + t * (src[i][1] - src[i - 1][1])];
            out.push(q);
            src.splice(i, 0, q);
            D = 0;
        } else {
            D += d;
        }
    }
    var last = src[src.length - 1];
    while (out.length < n) out.push([last[0], last[1]]);
    if (out.length > n) out.length = n;
    return out;
}

function rotateBy(pts, a) {
    var c = centroid(pts), cos = Math.cos(a), sin = Math.sin(a), out = [];
    for (var i = 0; i < pts.length; i++) {
        var dx = pts[i][0] - c[0], dy = pts[i][1] - c[1];
        out.push([dx * cos - dy * sin + c[0], dx * sin + dy * cos + c[1]]);
    }
    return out;
}

function indicativeAngle(pts) {
    var c = centroid(pts);
    return Math.atan2(c[1] - pts[0][1], c[0] - pts[0][0]);
}

function bbox(pts) {
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < pts.length; i++) {
        if (pts[i][0] < minX) minX = pts[i][0];
        if (pts[i][0] > maxX) maxX = pts[i][0];
        if (pts[i][1] < minY) minY = pts[i][1];
        if (pts[i][1] > maxY) maxY = pts[i][1];
    }
    return [minX, minY, maxX - minX, maxY - minY];
}

// echelle uniforme (garde les proportions : une ligne reste une ligne)
function scaleUniform(pts) {
    var b = bbox(pts);
    var s = Math.max(b[2], b[3]);
    if (s <= 1e-9) s = 1;
    var out = [];
    for (var j = 0; j < pts.length; j++) out.push([pts[j][0] / s, pts[j][1] / s]);
    return out;
}

function translateToOrigin(pts) {
    var c = centroid(pts), out = [];
    for (var i = 0; i < pts.length; i++) out.push([pts[i][0] - c[0], pts[i][1] - c[1]]);
    return out;
}

function normalize(points) {
    var pts = resample(points, N);
    if (!pts) return null;
    if (rotationInvariant) pts = rotateBy(pts, -indicativeAngle(pts));
    pts = scaleUniform(pts);
    pts = translateToOrigin(pts);
    return pts;
}

// ---------- $1 ----------

function pathDistance(a, b) {
    var d = 0;
    for (var i = 0; i < a.length; i++) d += dist(a[i], b[i]);
    return d / a.length;
}

function distanceAtAngle(pts, T, a) {
    return pathDistance(rotateBy(pts, a), T);
}

function distanceAtBestAngle(pts, T, a, b, prec) {
    var x1 = PHI * a + (1 - PHI) * b, f1 = distanceAtAngle(pts, T, x1);
    var x2 = (1 - PHI) * a + PHI * b, f2 = distanceAtAngle(pts, T, x2);
    while (Math.abs(b - a) > prec) {
        if (f1 < f2) {
            b = x2; x2 = x1; f2 = f1;
            x1 = PHI * a + (1 - PHI) * b; f1 = distanceAtAngle(pts, T, x1);
        } else {
            a = x1; x1 = x2; f1 = f2;
            x2 = (1 - PHI) * a + PHI * b; f2 = distanceAtAngle(pts, T, x2);
        }
    }
    return Math.min(f1, f2);
}

// meilleur score par classe, trie du plus proche au plus eloigne
function recognizeAll(pts) {
    var best = {}, names = [];
    for (var i = 0; i < templates.length; i++) {
        var t = templates[i];
        if (!t.pts) continue;
        var d = rotationInvariant
            ? distanceAtBestAngle(pts, t.pts, -ANGLE_RANGE, ANGLE_RANGE, ANGLE_PREC)
            : pathDistance(pts, t.pts);
        if (!(t.name in best)) { best[t.name] = d; names.push(t.name); }
        else if (d < best[t.name]) best[t.name] = d;
    }
    var out = [];
    for (var j = 0; j < names.length; j++)
        out.push({ name: names[j], score: Math.max(0, 1 - best[names[j]] / HALF_DIAG) });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
}

// ---------- sorties ----------

function flatten(pts) {
    var out = [];
    for (var i = 0; i < pts.length; i++) { out.push(pts[i][0]); out.push(pts[i][1]); }
    return out;
}

function emit() {
    if (!lastNorm) return;
    outlet(0, flatten(lastNorm));
    if (!autoRecognize) return;
    if (!templates.length) { lastTop = []; outlet(1, "none", 0); return; }

    var top = recognizeAll(lastNorm);
    lastTop = top;
    var best = top[0];
    var margin = top.length > 1 ? best.score - top[1].score : best.score;

    // decision : rejet si score trop faible, ambigu si 1er et 2e trop proches
    var name = best.name;
    if (rejectScore > 0 && best.score < rejectScore) name = "unknown";
    else if (minMargin > 0 && margin < minMargin) name = "ambiguous";

    lastResult = name + "  " + best.score.toFixed(2) + (name !== best.name ? "  (" + best.name + ")" : "");

    // details d'abord (sortie 3), resultat en dernier (sortie 1)
    var t = ["top"];
    for (var i = 0; i < 3 && i < top.length; i++) { t.push(top[i].name); t.push(top[i].score); }
    outlet(3, "margin", margin);
    outlet(3, t);
    outlet(1, name, best.score);
}

function info() {
    outlet(2, "templates", templates.length, "npoints", N, "values", N * 2,
           "rotate", rotationInvariant, "reject", rejectScore, "minmargin", minMargin);
}

// imprime tous les reglages dans la fenetre Max
function params() {
    var counts = {}, names = [], i;
    for (i = 0; i < templates.length; i++) {
        var n = templates[i].name;
        if (!(n in counts)) { counts[n] = 0; names.push(n); }
        counts[n]++;
    }
    var cls = [];
    for (i = 0; i < names.length; i++) cls.push(names[i] + " " + counts[names[i]]);
    post("unistroke : npoints " + N + " (" + (N * 2) + " valeurs), rotate " + rotationInvariant
         + ", autorecognize " + autoRecognize + "\n");
    post("  reject " + rejectScore + ", minmargin " + minMargin + "\n");
    post("  augmentparams " + augAngle + " " + augScale + " " + augNoise + " " + augTrim + "\n");
    post("  view " + viewC[0] + " " + viewC[1] + " " + viewR + "\n");
    post("  " + templates.length + " modeles" + (cls.length ? " : " + cls.join(", ") : "") + "\n");
}

// ---------- trace ----------

function beginStroke() { raw = []; disp = []; lastResult = ""; lastTop = []; }

function addPoint(mx, my, dx, dy) {
    raw.push([mx, my]);
    disp.push([dx, dy]);
    mgraphics.redraw();
}

function endStroke() {
    if (raw.length < MIN_POINTS) { mgraphics.redraw(); return; }
    var norm = normalize(raw);
    if (!norm) return;
    lastRaw = raw.slice();
    lastNorm = norm;
    emit();
    mgraphics.redraw();
}

function onclick(x, y, but) { beginStroke(); addPoint(x, -y, x, y); }
onclick.local = 1;

function ondrag(x, y, but) {
    if (but) addPoint(x, -y, x, y);
    else endStroke();
}
ondrag.local = 1;

// trace externe : x, y entre 0 et 1, y vers le bas (comme MediaPipe)
function begin() { beginStroke(); }
function point(x, y) {
    var s = mgraphics.size;
    addPoint(x, -y, x * s[0], y * s[1]);
}
function end() { endStroke(); }

// ---------- trace externe en coordonnees "math" (TouchDesigner draw_stroke) ----------
// x, y avec y vers le haut, dans le repere du corps (environ -2..2) ou de l'image.

var viewC = [0, 0], viewR = 2;

function view(cx, cy, r) {
    viewC = [cx, cy];
    viewR = r > 0 ? r : 1;
    mgraphics.redraw();
}

function toDisp(x, y) {
    var s = mgraphics.size, k = 0.45 * Math.min(s[0], s[1]) / viewR;
    return [s[0] / 2 + (x - viewC[0]) * k, s[1] / 2 - (y - viewC[1]) * k];
}

function mbegin() { beginStroke(); mgraphics.redraw(); }

function mpoint(x, y) {
    var d = toDisp(x, y);
    addPoint(x, y, d[0], d[1]);        // y deja vers le haut : pas d'inversion
}

function mstroke() {
    var a = arrayfromargs(arguments);  // n x1 y1 x2 y2 ...
    raw = []; disp = [];
    for (var i = 1; i + 1 < a.length; i += 2) {
        raw.push([a[i], a[i + 1]]);
        disp.push(toDisp(a[i], a[i + 1]));
    }
    endStroke();                        // normalise, sort le vecteur, reconnait
}

// ---------- seuils ----------

function reject(v) { rejectScore = Math.max(0, Math.min(1, v)); info(); }

function minmargin(v) { minMargin = Math.max(0, Math.min(1, v)); info(); }

// ---------- modeles ----------

function learn(name) {
    if (!lastRaw) { post("unistroke: rien a apprendre, dessinez d'abord\n"); return; }
    templates.push({ name: String(name), raw: lastRaw.slice(), pts: normalize(lastRaw) });
    var c = 0;
    for (var i = 0; i < templates.length; i++) if (templates[i].name === String(name)) c++;
    outlet(2, "learned", String(name), c);
    mgraphics.redraw();
}

function forget(name) {
    var keep = [];
    for (var i = 0; i < templates.length; i++) if (templates[i].name !== String(name)) keep.push(templates[i]);
    templates = keep;
    info();
    mgraphics.redraw();
}

// retire le dernier modele appris (a repeter pour remonter plus loin)
function undo() {
    if (!templates.length) { post("unistroke: aucun modele a retirer\n"); return; }
    var t = templates.pop();
    var c = 0;
    for (var i = 0; i < templates.length; i++) if (templates[i].name === t.name) c++;
    outlet(2, "removed", t.name, c);
    mgraphics.redraw();
}

function clear() { templates = []; info(); mgraphics.redraw(); }

function erase() { raw = []; disp = []; lastResult = ""; lastTop = []; mgraphics.redraw(); }

function rebuild() {
    for (var i = 0; i < templates.length; i++) templates[i].pts = normalize(templates[i].raw);
    if (lastRaw) lastNorm = normalize(lastRaw);
}

function rotate(v) { rotationInvariant = v ? 1 : 0; rebuild(); info(); mgraphics.redraw(); }

function npoints(n) { N = Math.max(4, Math.floor(n)); rebuild(); info(); mgraphics.redraw(); }

function autorecognize(v) { autoRecognize = v ? 1 : 0; }

function dump() {
    var counts = {}, names = [];
    for (var i = 0; i < templates.length; i++) {
        var n = templates[i].name;
        if (!(n in counts)) { counts[n] = 0; names.push(n); }
        counts[n]++;
    }
    for (var j = 0; j < names.length; j++) outlet(2, "class", names[j], counts[names[j]]);
    info();
}

function bang() { emit(); mgraphics.redraw(); }

// ---------- donnees pour un MLP (FluCoMa) ----------

function augmentparams(angleDeg, scaleVar, noise, trim) {
    augAngle = Math.max(0, angleDeg);
    augScale = Math.max(0, scaleVar);
    augNoise = Math.max(0, noise);
    augTrim = Math.max(0, Math.min(0.3, trim));
    outlet(2, "augment", augAngle, augScale, augNoise, augTrim);
}

function rnd() { return Math.random() * 2 - 1; }   // entre -1 et 1

// une variante plausible d'un trace : petite rotation, etirement, bruit, debut/fin rognes
function augment(src) {
    var n = src.length;
    var cut0 = Math.floor(Math.random() * augTrim * n);
    var cut1 = Math.floor(Math.random() * augTrim * n);
    var pts = src.slice(cut0, Math.max(cut0 + MIN_POINTS, n - cut1));
    var c = centroid(pts), b = bbox(pts), size = Math.max(b[2], b[3], 1e-9);
    var a = rnd() * augAngle * Math.PI / 180;
    var sx = 1 + rnd() * augScale, sy = 1 + rnd() * augScale;
    var cos = Math.cos(a), sin = Math.sin(a), out = [];
    for (var i = 0; i < pts.length; i++) {
        var dx = (pts[i][0] - c[0]) * sx, dy = (pts[i][1] - c[1]) * sy;
        out.push([dx * cos - dy * sin + rnd() * augNoise * size,
                  dx * sin + dy * cos + rnd() * augNoise * size]);
    }
    return out;
}

// sort chaque modele (et k variantes) : example <id> <classe> <N*2 valeurs>
function dumpdataset(k) {
    k = Math.max(0, Math.floor(k || 0));
    var count = 0;
    for (var i = 0; i < templates.length; i++) {
        for (var j = 0; j <= k; j++) {
            var pts = normalize(j === 0 ? templates[i].raw : augment(templates[i].raw));
            if (!pts) continue;
            outlet(3, ["example", "t" + i + "_" + j, templates[i].name].concat(flatten(pts)));
            count++;
        }
    }
    outlet(3, "dataset", count);
}

function savedict(dname) {
    var arr = [];
    for (var i = 0; i < templates.length; i++) arr.push({ name: templates[i].name, raw: flatten(templates[i].raw) });
    var d = new Dict(String(dname));
    d.parse(JSON.stringify({ templates: arr }));
    outlet(2, "saved", String(dname), templates.length);
}

function loaddict(dname) {
    var d = new Dict(String(dname));
    var obj;
    try { obj = JSON.parse(d.stringify()); } catch (e) { post("unistroke: dict illisible\n"); return; }
    if (!obj || !obj.templates) { post("unistroke: pas de templates dans " + dname + "\n"); return; }
    var arr = obj.templates;
    if (!(arr instanceof Array)) arr = [arr];
    templates = [];
    for (var i = 0; i < arr.length; i++) {
        var f = arr[i].raw, pts = [];
        for (var k = 0; k + 1 < f.length; k += 2) pts.push([f[k], f[k + 1]]);
        if (pts.length >= MIN_POINTS) templates.push({ name: String(arr[i].name), raw: pts, pts: normalize(pts) });
    }
    info();
    mgraphics.redraw();
}

// ---------- affichage ----------

function paint() {
    var g = mgraphics;
    var w = g.size[0], h = g.size[1];

    g.set_source_rgba(0.11, 0.11, 0.12, 1);
    g.rectangle(0, 0, w, h);
    g.fill();

    // trace
    if (disp.length > 1) {
        g.set_source_rgba(0.9, 0.9, 0.9, 1);
        g.set_line_width(3);
        g.move_to(disp[0][0], disp[0][1]);
        for (var i = 1; i < disp.length; i++) g.line_to(disp[i][0], disp[i][1]);
        g.stroke();
        g.set_source_rgba(0.3, 0.85, 0.4, 1);   // depart en vert
        g.ellipse(disp[0][0] - 5, disp[0][1] - 5, 10, 10);
        g.fill();
    }

    // apercu normalise (en bas a droite) : couleur = sens du trace
    if (lastNorm) {
        var bs = Math.min(w, h) * 0.3, bx = w - bs - 8, by = h - bs - 26;
        g.set_source_rgba(1, 1, 1, 0.08);
        g.rectangle(bx, by, bs, bs);
        g.fill();
        for (var j = 0; j < lastNorm.length; j++) {
            var t = j / (lastNorm.length - 1);
            var px = bx + bs * (0.5 + lastNorm[j][0] * 0.9);
            var py = by + bs * (0.5 - lastNorm[j][1] * 0.9);
            g.set_source_rgba(0.3 + 0.7 * t, 0.85 - 0.5 * t, 0.4 - 0.2 * t, 1);
            g.ellipse(px - 2, py - 2, 4, 4);
            g.fill();
        }
    }

    g.select_font_face("Arial");
    g.set_source_rgba(1, 1, 1, 0.95);
    g.set_font_size(18);
    g.move_to(10, 26);
    g.show_text(lastResult);

    // 2e et 3e candidats
    g.set_source_rgba(1, 1, 1, 0.55);
    g.set_font_size(12);
    for (var k = 1; k < 3 && k < lastTop.length; k++) {
        g.move_to(10, 28 + 18 * k);
        g.show_text(lastTop[k].name + "  " + lastTop[k].score.toFixed(2));
    }

    g.set_source_rgba(1, 1, 1, 0.5);
    g.set_font_size(11);
    g.move_to(10, h - 10);
    g.show_text(templates.length + " templates   N=" + N + " (" + (N * 2) + " values)"
        + (rotationInvariant ? "   rotate" : "")
        + (rejectScore > 0 ? "   reject " + rejectScore.toFixed(2) : "")
        + (minMargin > 0 ? "   margin " + minMargin.toFixed(2) : ""));
}

function onresize() { mgraphics.redraw(); }
onresize.local = 1;
