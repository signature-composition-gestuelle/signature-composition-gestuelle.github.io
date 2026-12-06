// vimu_panel3.js — panneau des deux voix du vimu-sampler, avec les grilles (projet SigNature)
// Objet : [v8ui] (Max 9), fichier dans le même dossier que vimu-sampler 07.maxpat.
// (vimu_panel.js 0.2.4 reste celui du patch 06.)
// Version du 04.12.2026 22:25
//
// Historique
//   04.12.2026 22:25  0.3.2 nom du son affiché sans son chemin (colonnes, moniteur, cases, messages en rouge) ;
//                          les menus de choix gardent le chemin dans le dossier
//   04.12.2026 17:20  0.3.1 plusieurs dossiers glissés ensemble (ou ajoutés pendant un chargement) : ils rejoignent la file
//                          d'attente au lieu d'être refusés ; avant, seul le premier était chargé dans polybuffer~
//   04.12.2026 16:30  0.3  grilles A et B : un son par case d'une grille n × m (1 à 6) placée devant la personne, dans le
//                          repère du tronc (/body3d/feat, poignets) ; réglage SOURCE par voix : SON FIXE · GRILLE A ·
//                          GRILLE B ; la case est lue au début du geste et garde son son jusqu'à la fin ; case vide,
//                          main hors grille ou position inconnue : la voix se tait. Page GRILLES : colonnes, lignes,
//                          zone, CALIBRER (3 s, une main à chaque coin), sons des cases, mains en direct. Grilles dans
//                          les presets et l'état. Son fixe : pilotage de groove~ inchangé.
//   04.12.2026 16:20  0.2.4 menus longs (sons) : molette / pavé tactile, ▲ ▼ page par page, ascenseur ; taper au clavier
//                          filtre la liste, ↑ ↓ choisissent, Entrée valide, Échap efface le filtre puis ferme
//   04.12.2026 16:10  0.2.3 sécurité : rappeler un preset (menu, ◂ ▸) ou changer / créer une pièce à la souris alors que
//                          les réglages diffèrent du preset en cours (ou n'ont jamais été sauvés) ouvre une confirmation :
//                          SAUVER ET CONTINUER · CONTINUER SANS SAUVER · ANNULER ; les messages ne sont jamais bloqués
//   04.12.2026 16:00  0.2.2 presets et état de la 0.1 (patch 05) : nom du son précédé de « append » nettoyé ; un ancien
//                          preset qui retrouve son son par le nom reçoit son identité complète (dossier, chemin, durée)
//   04.12.2026 15:50  0.2.1 PolyBuffer.dump() ne donne que le nom du fichier (vérifié dans Max 9.2) : le panneau garde
//                          lui-même les chemins complets chargés (Dict « vimu_panel_sons », qui survit au rechargement du
//                          script) et ne se sert de dump() que pour vérifier les noms et lire les durées
//   04.12.2026 15:30  0.2  banque de sons de la pièce (dossiers et fichiers glissés, enregistrés dans le fichier de
//                          presets), lieux de sons de la machine (secours, RELOCALISER), chargement seulement sur
//                          demande (CHARGER, /banque/charger), contenu lu dans polybuffer~ (PolyBuffer.dump), son de
//                          chaque voix enregistré par son identité (dossier, chemin, nom, durée) ; son absent = voix
//                          muette signalée en rouge ; glisser AJOUTER / REMPLACER. Pilotage de groove~ inchangé.
//   04.12.2026 14:20  0.1.1 sorties vers groove~ et line~ : outlet(n, a, b…) avec des arguments séparés, exactement
//                          comme vimu_voice.js 0.4 (avant : une liste ; doute pour un nombre seul, le 0 de relance) ;
//                          retiré l'oubli du lissage quand courbe ou inertie change (absent de vimu_voice.js 0.4) ;
//                          messages : mêmes règles qu'avant (bornes de l'ancien code seulement, mode et sample
//                          renvoyés agissent même sans changement, courbe / arret / porte / mode comme avant) ;
//                          horloge lue aux mêmes endroits que vimu_voice.js 0.4
//   03.12.2026 18:10  0.1  première version : logique de vimu_voice.js 0.4 pour les deux mains dans un seul
//                          [v8ui], interface à la td-params (barres de LED, 7 segments, matrice de points),
//                          moniteur vivant (rotation, enveloppe, voyants, courbe du mode 1, historique des
//                          modes 2 et 3), presets dans presets/vimu_presets_<nom>.json, dernier état rechargé
//                          à l'ouverture (vimu_panel_config.json). Remplace [v8 vimu_voice.js] et ses réglages.
//
// Entrées (une seule entrée) :
//   /vimu/l_palm <22 valeurs>  (ou l_index, r_palm, r_index) : données de virtual_imu ; chaque voix lit le
//                              capteur choisi dans son réglage CAPTEUR (gauche = l_…, droite = r_…)
//   gauche <22 valeurs> · droite <22 valeurs> : données directes, quel que soit le capteur choisi
//   /body3d/feat <25 valeurs> (ou body3d …) : position des poignets pour les grilles ([r vimu_body3d])
//   drop <chemin> : dossier ou fichier glissé ([dropfile] → [prepend drop]) : ajouté à la banque (ou la remplace),
//                   ou nouveau chemin d'un dossier à RELOCALISER
//   buf <nom> : nom du polybuffer~ (défaut sons) · sons clear | append <nom> · count <n> : ancienne liste (secours)
//
// Grilles :
//   /grille/a|b/colonnes <1-6> · /lignes <1-6> · /taille <c> <l> · /zone <gauche> <droite> <bas> <haut> (largeurs
//   d'épaules, autour du milieu des épaules) · /case <col> <ligne> <n° du son, nom ou aucun> · /vider · /calibrer ·
//   /copier <a|b> · /gauche/grille fixe|a|b · /page jeu|grilles
//
// Banque de sons (la pièce) et lieux de sons (la machine) :
//   /banque/charger · /banque/ajouter <chemin> · /banque/remplacer <chemin> · /banque/retirer <n ou nom> ·
//   /banque/relocaliser <n> <chemin> · /banque/glisser ajouter|remplacer · /banque/sousdossiers 0|1 · /banque/liste ·
//   /banque/choisi <chemin> (réponse de [opendialog fold]) · /lieux/ajouter <chemin> · /lieux/retirer <n> · /lieux/liste
//
// Messages de réglage (à la spat5) :
//   /gauche/<param> <valeur> · /droite/<param> <valeur> · /deux/<param> <valeur> (les deux voix)
//   /<voix>/<param> get | default | lock | unlock | ramp <cible> <ms> | stop
//   <param> <valeur> sans voix : les deux voix (comme les anciens messages de vimu_voice.js)
//   params : mode 1|2|3 · actif 0|1 · capteur palm|index · sample <i ou nom> · porte 0|1|2 · dead · relance ·
//            random · courbe oct|lin · vmin · vmax · rotmax · ref · inertie · hyst · arret vitesse|volume ·
//            fixe · lacher · onset · seuil   (sens de chaque réglage : voir vimu_voice.js 0.4, inchangé)
//   /copy gauche droite (ou droite gauche) : copie les réglages sauf actif, capteur et son
//   /preset/save <nom> [gauche|droite|deux] · /preset/recall <nom ou numéro> · /preset/undo ·
//   /preset/delete <nom> · /preset/rename <ancien> <nouveau> · /preset/number <nom> <n|none> ·
//   /preset/next · /preset/prev · /preset/list · /preset/file <nom>
//   /dump · version · theme ambre|vert|cyan · brightness 0.2…1 · glow 0…7 · typed <code> ([key] → [prepend typed] :
//   saisie des valeurs et des noms, recherche dans un menu ouvert)
//
// Sorties : 0 1 2 voix gauche, 3 4 5 voix droite :
//             vitesse <v> <ms> → [line~] → groove~ · gain <g> <ms> → [line~] · messages pour groove~ (position, set, loop)
//           6 chaque changement de réglage : /<voix>/<param> <valeur> (et réponses à get)
//           7 événements : <voix> saisi | lache | geste | declenche <gain> | main perdue | son_introuvable <nom> |
//             son_non_charge <nom> · banque <état> <sons> <introuvables> · dialog (ouvrir [opendialog fold]) ·
//             info / error <texte>
//
// Souris : glisser sur une barre (Maj = fin) · Alt-clic = valeur par défaut · double-clic sur la valeur = la taper
//   (Entrée valide, Échap annule) · cadenas = verrou (ni messages ni presets ne changent le réglage) ·
//   les réglages qui ne servent pas dans le mode choisi sont grisés (ils restent réglables).

autowatch = 1;
inlets = 1;
outlets = 8;

mgraphics.init();
mgraphics.relative_coords = 0;
mgraphics.autofill = 0;

var VERSION = '0.3.2';
var VDATE = '04.12.2026 22:25';
post('vimu_panel3.js ' + VERSION + ' · ' + VDATE + '\n');

setinletassist(0, 'données /vimu/…, réglages, presets');
setoutletassist(0, 'gauche : vitesse → line~');
setoutletassist(1, 'gauche : gain → line~');
setoutletassist(2, 'gauche : groove~');
setoutletassist(3, 'droite : vitesse → line~');
setoutletassist(4, 'droite : gain → line~');
setoutletassist(5, 'droite : groove~');
setoutletassist(6, 'changements /<voix>/<param> <valeur>');
setoutletassist(7, 'événements et infos');

// ---------------------------------------------------------------- réglages d'une voix

// kind : num | toggle | seg (2 ou 3 choix, boutons) | sample (menu des sons) | mode (boutons en tête de voix)
var PARS = [
    { n: 'mode', label: 'MODE', kind: 'mode', items: [1, 2, 3], labels: ['BOUTON', 'ARCHET', 'DÉCLENCH.'], def: 1, group: 'tete' },
    { n: 'actif', label: 'ACTIF', kind: 'toggle', def: 1, group: 'tete' },
    { n: 'capteur', label: 'CAPTEUR', kind: 'seg', items: ['palm', 'index'], labels: ['PAUME', 'INDEX'], def: 'palm', group: 'son' },
    { n: 'grille', label: 'SOURCE', kind: 'seg', items: ['fixe', 'a', 'b'], labels: ['SON FIXE', 'GRILLE A', 'GRILLE B'], def: 'fixe', group: 'son' },
    { n: 'sample', label: 'SON', kind: 'sample', def: 0, group: 'son' },
    { n: 'porte', label: 'PORTE', kind: 'seg', items: [0, 1, 2], labels: ['AUCUNE', 'FERMÉE', 'OUVERTE'], def: 0, group: 'son' },
    { n: 'dead', label: 'DEAD °/S', kind: 'num', min: 0, max: 150, def: 25, dec: 0, group: 'son' },
    { n: 'relance', label: 'RELANCE', kind: 'toggle', def: 1, group: 'son' },
    { n: 'random', label: 'RANDOM', kind: 'toggle', def: 0, group: 'son' },
    { n: 'courbe', label: 'COURBE', kind: 'seg', items: ['oct', 'lin'], labels: ['OCTAVES', 'LINÉAIRE'], def: 'oct', group: 'm1', numMap: { 0: 'lin', 1: 'oct' } },
    { n: 'vmin', label: 'VMIN', kind: 'num', min: 0, max: 2, def: 0, dec: 2, group: 'm1', st: 1 },
    { n: 'vmax', label: 'VMAX', kind: 'num', min: 0.05, max: 4, def: 2, dec: 2, group: 'm1', st: 1 },
    { n: 'rotmax', label: 'ROTMAX °/S', kind: 'num', min: 10, max: 1080, def: 360, dec: 0, group: 'm1' },
    { n: 'ref', label: 'REF °/S', kind: 'num', min: 10, max: 1080, def: 180, dec: 0, group: 'm1' },
    { n: 'inertie', label: 'INERTIE MS', kind: 'num', min: 0, max: 2000, def: 0, dec: 0, group: 'm1' },
    { n: 'hyst', label: 'HYST', kind: 'num', min: 0, max: 1, def: 0.7, dec: 2, group: 'm1' },
    { n: 'arret', label: 'ARRÊT', kind: 'seg', items: ['vitesse', 'volume'], labels: ['VITESSE', 'VOLUME'], def: 'vitesse', group: 'm1', numMap: { 0: 'vitesse', 1: 'volume' } },
    { n: 'fixe', label: 'FIXE', kind: 'toggle', def: 0, group: 'm1' },
    { n: 'lacher', label: 'LÂCHER MS', kind: 'num', min: 0, max: 3000, def: 1500, dec: 0, group: 'm1' },
    { n: 'onset', label: 'ONSET', kind: 'num', min: 0, max: 1, def: 0.05, dec: 3, group: 'm2' },
    { n: 'seuil', label: 'SEUIL', kind: 'num', min: 0, max: 1, def: 0.3, dec: 2, group: 'm3' }
];
var PBY = {};
PARS.forEach(function (p) { PBY[p.n] = p; });
var GROUPS = [
    { id: 'son', label: 'SON ET GESTE', mode: 0 },
    { id: 'm1', label: 'MODE 1 · BOUTON', mode: 1 },
    { id: 'm2', label: 'MODE 2 · ARCHET', mode: 2 },
    { id: 'm3', label: 'MODE 3 · DÉCLENCHEMENT', mode: 3 }
];
var NOCOPY = { actif: 1, capteur: 1, sample: 1 };

// le réglage sert-il dans le mode choisi ? (sinon il est grisé)
function used(p, v) {
    var m = v.v.mode, oct = v.v.courbe === 'oct';
    switch (p.n) {
        case 'random': return m !== 1 && v.v.grille === 'fixe';
        case 'sample': return v.v.grille === 'fixe';
        case 'relance': return m !== 3;
        case 'courbe': case 'vmin': case 'vmax': case 'inertie': case 'hyst':
        case 'arret': case 'fixe': case 'lacher': return m === 1;
        case 'rotmax': return m === 1 && oct;
        case 'ref': return (m === 1 && !oct) || m === 3;
        case 'onset': return m === 2;
        case 'seuil': return m === 3;
        default: return true;
    }
}

// ---------------------------------------------------------------- sons et banque de sons
//
// La banque appartient à la pièce (fichier de presets) : liste des dossiers et fichiers glissés, avec leur
// chemin complet. Les lieux de sons appartiennent à la machine (vimu_panel_config.json) : ils servent
// seulement à retrouver un dossier dont le chemin ne marche plus. Le chargement dans polybuffer~ ne se fait
// que sur demande (CHARGER, /banque/charger) ; ce que contient polybuffer~ est lu dans polybuffer~ lui-même.
// Chaque voix désigne son son par son identité (dossier de la banque, chemin dans le dossier, nom, durée) :
// un son absent rend la voix muette, signalée en rouge (jamais un autre son à la place).

var BUF = 'sons', NAMES = [], COUNT = -1;
var SOUNDS = [];                                 // contenu de polybuffer~ : { name, path, key, dur, src, rel }
var REC = [];                                    // chemins complets chargés par le panneau, dans l'ordre (dump() ne donne que le nom)
var BANK = { sources: [], sub: 1 };              // banque de la pièce (dans le fichier de presets)
var RES = {};                                    // par dossier : { path, status: ok | introuvable, n }
var LIEUX = [];                                  // lieux de sons de cette machine
var DROPMODE = 'ajouter';                        // glisser un dossier : ajouter | remplacer
var LOAD = null;                                 // chargement en cours : { queue, done, total, t0 }
var AUDIO = /\.(wav|wave|aif|aiff|aifc|flac|mp3|m4a|caf|ogg|opus)$/i;

function soundCount() { return SOUNDS.length || (COUNT >= 0 ? COUNT : NAMES.length); }
// nom seul du fichier, pour l'affichage (le chemin dans le dossier reste dans les menus de choix)
function shortName(i) {
    if (SOUNDS[i]) return SOUNDS[i].name;
    var n = NAMES[i] !== undefined ? String(NAMES[i]) : '';
    return n ? n.substring(n.lastIndexOf('/') + 1) : (soundCount() ? 'SON ' + (i + 1) : 'AUCUN SON');
}
function sndShort(id) { return id ? String(id.name || id.rel || '').replace(/^append\s+/, '') : ''; }
function soundName(i) {
    if (SOUNDS[i]) return BANK.sources.length > 1 && SOUNDS[i].src ? srcName(SOUNDS[i].src) + '/' + SOUNDS[i].rel : (SOUNDS[i].rel || SOUNDS[i].name);
    return NAMES[i] !== undefined ? NAMES[i] : (soundCount() ? 'SON ' + (i + 1) : 'AUCUN SON');
}
function srcById(id) { for (var i = 0; i < BANK.sources.length; i++) if (BANK.sources[i].id === id) return BANK.sources[i]; return null; }
function srcName(id) { var s = srcById(id); return s ? s.name : '?'; }

// chemins : Max écrit « Macintosh HD:/Users/… », le système « /Users/… » ou « /Volumes/SSD/… »
function pstrip(p) {
    p = String(p).replace(/\\/g, '/');
    var m = p.match(/^([^\/:]+):(\/.*)$/);
    if (m) p = m[2];
    m = p.match(/^\/Volumes\/[^\/]+(\/.*)$/);
    if (m) p = m[1];
    return p.replace(/\/+$/, '');
}
function pkey(p) { return pstrip(p).toLowerCase(); }
function joinp(a, b) { return String(a).replace(/\/+$/, '') + '/' + String(b).replace(/^\/+/, ''); }
function baseName(p) { p = String(p).replace(/\/+$/, ''); var i = p.lastIndexOf('/'); return (i >= 0 ? p.substring(i + 1) : p).replace(/^[^:]*:/, ''); }
function parentPath(p) { p = String(p).replace(/\/+$/, ''); var i = p.lastIndexOf('/'); return i > 0 ? p.substring(0, i) : p; }

// contenu d'un dossier ; null s'il est introuvable (ou vide)
function listDir(path) {
    var fo = null, files = [], dirs = [], c = 0;
    try { fo = new Folder(path); } catch (e) { return null; }
    if (!fo) return null;
    try {
        c = Number(fo.count) || 0;
        fo.typelist = [];
        while (!fo.end) {
            var n = String(fo.filename), t = String(fo.filetype);
            if (n && n.charAt(0) !== '.') {
                if (t === 'fold') dirs.push(n);
                else if (AUDIO.test(n)) files.push(n);
            }
            fo.next();
        }
        fo.close();
    } catch (e2) { return null; }
    if (!c && !files.length && !dirs.length) return null;
    return { files: files, dirs: dirs };
}
function natCmp(a, b) {
    var x = a.toLowerCase(), y = b.toLowerCase();
    return x < y ? -1 : (x > y ? 1 : 0);
}
// tous les sons d'un dossier (et de ses sous-dossiers si sub), triés par chemin
function scanSource(path, sub, rel, depth, out) {
    out = out || []; rel = rel || ''; depth = depth || 0;
    var d = listDir(path);
    if (!d) return out;
    d.files.sort(natCmp).forEach(function (f) { out.push({ rel: rel + f, path: joinp(path, f) }); });
    if (sub && depth < 6) d.dirs.sort(natCmp).forEach(function (s) { scanSource(joinp(path, s), sub, rel + s + '/', depth + 1, out); });
    return out;
}

// retrouve un dossier (ou un fichier) de la banque : chemin enregistré, puis lieux de cette machine,
// puis à côté du patch, puis (fichier seul) les chemins de recherche de Max
function resolveSource(src) {
    var cands = [src.path], f = folder();
    for (var i = 0; i < LIEUX.length; i++) {
        cands.push(joinp(LIEUX[i], src.name));
        if (src.parent) cands.push(joinp(joinp(LIEUX[i], src.parent), src.name));
    }
    if (f) { cands.push(f + src.name); cands.push(f + 'sons/' + src.name); }
    for (var k = 0; k < cands.length; k++) {
        if (src.kind === 'file' ? fileExists(cands[k]) : listDir(cands[k])) return cands[k];
    }
    if (src.kind === 'file') {
        try {
            var fi = new File(src.name, 'read');
            if (fi.isopen) { var fp = joinp(String(fi.foldername), String(fi.filename)); fi.close(); return fp; }
            fi.close();
        } catch (e) { }
    }
    return null;
}
function resolveSources() {
    RES = {};
    for (var i = 0; i < BANK.sources.length; i++) {
        var s = BANK.sources[i], r = resolveSource(s);
        RES[s.id] = { path: r, status: r ? 'ok' : 'introuvable', n: 0 };
    }
    attachSources();
}

// ---------------------------------------------------------------- polybuffer~

var PB = null;
function pb() {
    if (!PB) { try { PB = new PolyBuffer(BUF); } catch (e) { PB = null; } }
    return PB;
}
function pbCount() { var b = pb(); if (!b) return 0; try { return Number(b.count) || 0; } catch (e) { return 0; } }
// liste des chemins chargés, gardée dans un Dict nommé : elle survit au rechargement du script tant que Max est ouvert
function recSave() { try { var d = new Dict('vimu_panel_' + BUF); d.parse(JSON.stringify({ rec: REC })); } catch (e) { } }
function recLoad() {
    try { var d = new Dict('vimu_panel_' + BUF), o = JSON.parse(d.stringify()); if (o && o.rec && o.rec.length !== undefined) REC = o.rec; } catch (e) { }
}
// dump() (Max 9.2) : à plat, 6 valeurs par son : numéro, nom du buffer, nom du fichier (sans chemin), durée (ms), canaux, fréquence
function pbRows() {
    var b = pb(), d;
    if (!b) return null;
    try { d = b.dump(); } catch (e) { return null; }
    if (!d || !d.length) return pbCount() ? null : [];
    var rows = [];
    if (Array.isArray(d[0])) d.forEach(function (r) { rows.push(r); });
    else for (var i = 0; i + 5 < d.length; i += 6) rows.push(d.slice(i, i + 6));
    if (!rows.length || typeof rows[0][2] !== 'string') return null;
    rows.sort(function (a, b2) { return Number(a[0]) - Number(b2[0]); });
    return rows.map(function (r) { return { buf: String(r[1]), file: String(r[2]), dur: Number(r[3]) || 0 }; });
}
// relit polybuffer~ et rattache chaque son à un dossier de la banque
function scanPoly() {
    if (!REC.length) recLoad();
    var rows = pbRows(), n = pbCount();
    if (rows === null) rows = REC.length === n ? REC.map(function (r) { return { file: baseName(r.path), dur: 0 }; }) : [];
    // les chemins gardés par le panneau ne valent que s'ils correspondent exactement (nombre et noms, dans l'ordre)
    var recOk = REC.length === rows.length;
    for (var i = 0; recOk && i < rows.length; i++) if (baseName(REC[i].path) !== rows[i].file) recOk = false;
    if (!recOk && REC.length) { REC = []; recSave(); }
    SOUNDS = rows.map(function (r, k) {
        var path = recOk ? REC[k].path : r.file;                 // sinon : nom seul, dossier inconnu
        return { name: r.file, path: path, key: recOk ? pkey(path) : '', dur: r.dur, src: '', rel: '' };
    });
    attachSources();
}
function attachSources() {
    for (var id in RES) RES[id].n = 0;
    for (var i = 0; i < SOUNDS.length; i++) {
        var S = SOUNDS[i];
        S.src = ''; S.rel = S.name;
        if (!S.key) continue;                                       // dossier inconnu
        for (var j = 0; j < BANK.sources.length; j++) {
            var src = BANK.sources[j], r = RES[src.id];
            if (!r || !r.path) continue;
            var k = pkey(r.path);
            if (src.kind === 'file' ? S.key === k : S.key.indexOf(k + '/') === 0) {
                S.src = src.id;
                S.rel = src.kind === 'file' ? src.name : pstrip(S.path).substring(pstrip(r.path).length + 1);
                r.n++;
                break;
            }
        }
    }
    dirty = true;
}

function bankState() {
    if (LOAD) return 'chargement';
    if (!BANK.sources.length) return SOUNDS.length ? 'hors banque' : 'vide';
    var loaded = 0, missing = 0;
    BANK.sources.forEach(function (s) { var r = RES[s.id]; if (r && r.n > 0) loaded++; else if (!r || r.status === 'introuvable') missing++; });
    if (!loaded) return 'non chargée';
    return loaded + missing < BANK.sources.length ? 'partielle' : 'chargée';
}
function missingCount() { var n = 0; BANK.sources.forEach(function (s) { if (!RES[s.id] || RES[s.id].status === 'introuvable') n++; }); return n; }

// chargement par petits paquets (l'interface reste vivante et montre la progression)
function bankLoad(clear, only) {
    if (!pb()) { err('pas de polybuffer~ ' + BUF + ' dans le patch'); return; }
    if (LOAD && clear) { LOAD = null; loadTask.cancel(); }           // CHARGER pendant un chargement : on repart de zéro
    resolveSources();
    var have = {}, queue = [];
    if (clear) { try { PB.clear(); } catch (e) { } REC = []; SOUNDS = []; recSave(); }
    else {
        SOUNDS.forEach(function (S) { if (S.key) have[S.key] = 1; });
        REC.forEach(function (r) { have[pkey(r.path)] = 1; });          // déjà chargés pendant le chargement en cours
        if (LOAD) LOAD.queue.forEach(function (f) { have[pkey(f.path)] = 1; });
    }
    BANK.sources.forEach(function (s) {
        if (only && s.id !== only) return;
        var r = RES[s.id];
        if (!r || !r.path) return;
        var files = s.kind === 'file' ? [{ rel: s.name, path: r.path }] : scanSource(r.path, BANK.sub);
        files.forEach(function (f) { if (!have[pkey(f.path)]) { have[pkey(f.path)] = 1; queue.push(f); } });
    });
    if (LOAD) {                                                         // un chargement est en cours : on s'ajoute à sa file
        LOAD.queue = LOAD.queue.concat(queue);
        LOAD.total += queue.length;
        dirty = true;
        return;
    }
    if (!queue.length) { scanPoly(); resolveAll(); bankReport(); return; }
    LOAD = { queue: queue, done: 0, total: queue.length, t0: now() };
    footer('CHARGEMENT DE ' + queue.length + ' SONS…');
    loadTask.repeat();
}
var loadTask = new Task(function () {
    if (!LOAD) { loadTask.cancel(); return; }
    var t0 = now();
    while (LOAD.queue.length && now() - t0 < 25) {
        var f = LOAD.queue.shift();
        try { PB.append(f.path); REC.push(f); } catch (e) { post('vimu_panel : chargement impossible ' + f.path + '\n'); }
        LOAD.done++;
    }
    dirty = true;
    if (!LOAD.queue.length) {
        loadTask.cancel();
        var ms = now() - LOAD.t0;
        LOAD = null;
        recSave();
        scanPoly(); resolveAll();
        bankReport(ms);
    }
}, this);
loadTask.interval = 5;

function bankReport(ms) {
    var miss = missingCount(), st = bankState();
    var txt = SOUNDS.length + ' SONS CHARGÉS' + (ms ? ' EN ' + (ms / 1000).toFixed(1) + ' S' : '') + (miss ? ' · ' + miss + ' INTROUVABLE' + (miss > 1 ? 'S' : '') : '');
    footer(txt, miss > 0);
    outlet(7, 'banque', st, SOUNDS.length, miss);
}

function saveBank() { PS.data.banque = { sources: BANK.sources, sub: BANK.sub }; writePresets(); dirty = true; }
function newId() { var n = 0; BANK.sources.forEach(function (s) { var m = /^d(\d+)$/.exec(s.id); if (m) n = Math.max(n, Number(m[1])); }); return 'd' + (n + 1); }

// glisser ou choisir un dossier (ou un fichier)
function addSource(path, mode) {
    path = String(path);
    var kind = listDir(path) ? 'dir' : (AUDIO.test(path) && fileExists(path) ? 'file' : null);
    if (!kind) { err('ni dossier de sons ni fichier son : ' + path); return; }
    var key = pkey(path);
    for (var i = 0; i < BANK.sources.length; i++) {
        if (pkey(BANK.sources[i].path) === key && mode !== 'remplacer') {
            footer('DÉJÀ DANS LA BANQUE : ' + BANK.sources[i].name);
            bankLoad(false, BANK.sources[i].id);
            return;
        }
    }
    var src = { id: mode === 'remplacer' ? 'd1' : newId(), name: baseName(path), path: path, parent: baseName(parentPath(path)), kind: kind };
    if (mode === 'remplacer') { BANK.sources = [src]; saveBank(); bankLoad(true); }
    else { BANK.sources.push(src); saveBank(); bankLoad(false, src.id); }
}
function removeSource(id) {
    var s = srcById(id);
    if (!s) return;
    var wasLoaded = RES[id] && RES[id].n > 0;
    BANK.sources = BANK.sources.filter(function (x) { return x.id !== id; });
    delete RES[id];
    saveBank();
    if (wasLoaded) bankLoad(true);           // polybuffer~ ne sait pas retirer un seul son : on recharge le reste
    else { attachSources(); resolveAll(); }
    footer('RETIRÉ DE LA BANQUE : ' + s.name);
}
function relocate(id, path) {
    var s = srcById(id);
    if (!s) return;
    path = String(path);
    if (s.kind === 'dir' ? !listDir(path) : !fileExists(path)) { err('introuvable : ' + path); return; }
    s.path = path; s.name = baseName(path); s.parent = baseName(parentPath(path));
    addLieu(parentPath(path), true);
    saveBank();
    resolveSources();                         // le nouveau lieu peut aussi retrouver d'autres dossiers
    footer('RELOCALISÉ : ' + s.name);
    if (bankState() !== 'non chargée') bankLoad(false);
    else resolveAll();
}
function addLieu(path, quiet) {
    path = String(path).replace(/\/+$/, '');
    for (var i = 0; i < LIEUX.length; i++) if (pkey(LIEUX[i]) === pkey(path)) return;
    LIEUX.push(path); saveStateSoon(); dirty = true;
    if (!quiet) { resolveSources(); footer('LIEU DE SONS AJOUTÉ : ' + path); }
}
function removeLieu(i) { if (i >= 0 && i < LIEUX.length) { LIEUX.splice(i, 1); saveStateSoon(); resolveSources(); dirty = true; } }

// demande un dossier au patch : [route dialog] → [opendialog fold] → [prepend /banque/choisi]
function askFolder(purpose, id) { UI.dlg = { purpose: purpose, id: id }; outlet(7, 'dialog'); }
function chosen(path) {
    var d = UI.dlg; UI.dlg = null;
    if (!d) { addSource(path, DROPMODE); return; }
    if (d.purpose === 'add') addSource(path, 'ajouter');
    else if (d.purpose === 'reloc') relocate(d.id, path);
    else if (d.purpose === 'lieu') addLieu(path);
}
function dropped(path) {
    if (UI.reloc) { var id = UI.reloc; UI.reloc = null; relocate(id, path); return; }
    addSource(path, DROPMODE);
}

function bankCmd(cmd, a) {
    var arg = a.join(' ');
    switch (cmd) {
        case 'charger': bankLoad(true); break;
        case 'ajouter': addSource(arg, 'ajouter'); break;
        case 'remplacer': addSource(arg, 'remplacer'); break;
        case 'retirer': { var s = srcById(arg) || BANK.sources[Number(arg) - 1] || BANK.sources.filter(function (x) { return x.name === arg; })[0]; if (s) removeSource(s.id); else err('banque : dossier inconnu ' + arg); break; }
        case 'relocaliser': { var r = BANK.sources[Number(a[0]) - 1]; if (r) relocate(r.id, a.slice(1).join(' ')); else err('relocaliser <n> <chemin>'); break; }
        case 'glisser': if (arg === 'ajouter' || arg === 'remplacer') { DROPMODE = arg; saveStateSoon(); dirty = true; } break;
        case 'sousdossiers': BANK.sub = Number(a[0]) ? 1 : 0; saveBank(); break;
        case 'choisi': chosen(arg); break;
        case 'annule': UI.dlg = null; break;
        case 'liste':
            BANK.sources.forEach(function (s, i) { var r = RES[s.id] || {}; outlet(7, 'banque', i + 1, s.name, r.status || '?', r.n || 0, r.path || s.path); });
            break;
        default: err('banque : commande inconnue ' + cmd);
    }
    dirty = true;
}
function lieuxCmd(cmd, a) {
    if (cmd === 'ajouter') addLieu(a.join(' '));
    else if (cmd === 'retirer') removeLieu(Number(a[0]) - 1);
    else if (cmd === 'liste') LIEUX.forEach(function (l, i) { outlet(7, 'lieu', i + 1, l); });
    else err('lieux : commande inconnue ' + cmd);
}

// ---------------------------------------------------------------- son d'une voix

// presets de la version 0.1 (patch 05) : le son n'était qu'un nom, parfois précédé de « append » (sortie de [folder])
function legacySnd(o) {
    if (!o) return null;
    if (typeof o === 'string') o = { name: o };
    if (!o.src && o.name) { o = JSON.parse(JSON.stringify(o)); o.name = String(o.name).replace(/^append\s+/, ''); if (o.rel) o.rel = String(o.rel).replace(/^append\s+/, ''); }
    return o;
}
function identOf(i) {
    var S = SOUNDS[i];
    return S ? { src: S.src, rel: S.rel, name: S.name, dur: Math.round(S.dur), path: S.path } : null;
}
function findSound(id) {
    if (!id) return -1;
    var i, best = -1;
    if (id.src && id.rel) for (i = 0; i < SOUNDS.length; i++) if (SOUNDS[i].src === id.src && SOUNDS[i].rel === id.rel) return i;
    if (id.path) { var k = pkey(id.path); for (i = 0; i < SOUNDS.length; i++) if (SOUNDS[i].key && SOUNDS[i].key === k) return i; }
    if (id.rel) for (i = 0; i < SOUNDS.length; i++) if (SOUNDS[i].rel === id.rel) return i;
    for (i = 0; i < SOUNDS.length; i++) {
        if (SOUNDS[i].name !== id.name) continue;
        if (id.dur && SOUNDS[i].dur && Math.abs(SOUNDS[i].dur - id.dur) > 50) continue;   // même nom mais autre son
        if (best < 0) best = i;
    }
    return best;
}
// cherche le son de la voix ; s'il manque, la voix se tait (jamais un autre son)
function resolveVoice(v) {
    if (!v.snd) { setNoSnd(v, 0, ''); return; }
    var i = findSound(v.snd);
    if (i >= 0) {
        if (v.v.sample !== i) setVal(v, PBY.sample, i, 'resolve');
        if (!v.snd.src && SOUNDS[i].src) { v.snd = identOf(i); saveStateSoon(); }   // ancien preset : identité complétée
        setNoSnd(v, 0, 'ok');
        return;
    }
    var src = v.snd.src ? srcById(v.snd.src) : null, r = src ? RES[src.id] : null;
    var state = !SOUNDS.length || (r && r.status === 'ok' && !r.n) ? 'non chargé' : 'introuvable';
    setNoSnd(v, 1, state);
}
function resolveAll() { for (var i = 0; i < 2; i++) resolveVoice(VOICES[i]); }
function setNoSnd(v, on, state) {
    var s = v.s;
    if (on && (!s.nosnd || s.sndState !== state)) {
        if (!s.nosnd) v.out(1, 0, 300);
        v.event(state === 'introuvable' ? 'son_introuvable' : 'son_non_charge', v.snd ? v.snd.name : '');
    }
    s.nosnd = on ? 1 : 0; s.sndState = state; dirty = true;
}

// ---------------------------------------------------------------- une voix (logique de vimu_voice.js 0.4)

var I_GX = 9, I_GY = 10, I_GZ = 11, I_ROT = 14, I_ENV = 15, I_CLOSED = 18, I_VALID = 21;

function Voice(name, side, base) {
    this.name = name; this.side = side; this.base = base; this.v = {};
    for (var i = 0; i < PARS.length; i++) this.v[PARS[i].n] = PARS[i].def;
    this.s = { valid: 1, wasClosed: 0, wasActive: 0, armed: 1, lastTrig: -1e9, lastSign: 1, moving: 0,
               smoothLog: null, lastT: 0, lastRate: 1, raw: 0, env: 0, closed: 0, holding: 0,
               rate: 0, gain: 0, lastData: -1e9, n: 0, hz: 0, ev: '', evT: -1e9, hist: [], nosnd: 0, sndState: '',
               cell: null, cellGrid: '', cellState: '', cellOk: 0 };
    this.snd = null;                             // identité du son : { src, rel, name, dur, path }
}
// mêmes appels qu'avant : outlet(n, a, b…) avec des arguments séparés, comme dans vimu_voice.js 0.4
Voice.prototype.out = function (k) {
    var a = Array.prototype.slice.call(arguments, 1);
    outlet.apply(null, [this.base + k].concat(a));
};
Voice.prototype.event = function () {
    var a = Array.prototype.slice.call(arguments);
    this.s.ev = a.join(' '); this.s.evT = now();
    outlet(7, [this.name].concat(a));
};
Voice.prototype.setBuffer = function () { this.out(2, 'set', BUF + '.' + (Math.max(0, Math.floor(this.v.sample)) + 1)); };
Voice.prototype.pickNext = function () {
    var c = soundCount();
    if (this.v.random && c > 1) {
        var j = Math.floor(Math.random() * c);
        if (j === this.v.sample) j = (j + 1) % c;
        this.v.sample = j; this.setBuffer();
        if (SOUNDS[j]) this.snd = identOf(j);
        outlet(6, '/' + this.name + '/sample', j);
    }
};
Voice.prototype.gateOk = function (closed) {
    if (this.v.porte === 1) return closed === 1;
    if (this.v.porte === 2) return closed === 0;
    return true;
};
Voice.prototype.resetMode = function () {
    var s = this.s, m = this.v.mode;
    s.wasActive = 0; s.armed = 1; s.wasClosed = 0; s.moving = 0; s.smoothLog = null;
    this.out(1, 0, 100);
    if (m === 1) { this.out(2, 'loop', 1); this.out(0, 0, 50); }
    if (m === 2) { this.out(2, 'loop', 1); this.out(0, 1, 50); }
    if (m === 3) { this.out(2, 'loop', 0); this.out(0, 1, 50); }
    this.event('mode', ['bouton', 'archet', 'declenchement'][m - 1]);
};
// après un changement de réglage
Voice.prototype.apply = function (n) {
    if (n === 'mode') this.resetMode();
    else if (n === 'sample') this.setBuffer();
    else if (n === 'actif') { if (!this.v.actif) { this.out(1, 0, 300); this.event('coupee'); } else this.event('active'); }
};

// vitesse de lecture du mode 1 pour une rotation brute, sans l'inertie (aussi pour la courbe affichée)
Voice.prototype.speedFor = function (raw) {
    var v = this.v, rot = Math.max(0, raw - v.dead), hi = Math.max(v.vmin, v.vmax);
    if (v.courbe === 'oct' && v.vmin > 0) return v.vmin * Math.pow(hi / v.vmin, Math.min(1, rot / v.rotmax));
    if (v.courbe === 'oct') return hi * Math.min(1, rot / v.rotmax);
    return Math.min(Math.max(rot / v.ref, v.vmin), hi);
};

Voice.prototype.data = function (d) {
    if (d.length <= I_VALID) return;
    var v = this.v, s = this.s;
    s.n++; s.lastData = now(); s.raw = d[I_ROT]; s.env = d[I_ENV]; s.closed = d[I_CLOSED] ? 1 : 0;
    var trig = 0;
    dirty = true;
    if (!v.actif || (s.nosnd && v.grille === 'fixe')) { s.valid = d[I_VALID] ? 1 : 0; this.hist(0); return; }   // voix coupée ou son absent : silence

    var gx = d[I_GX], gy = d[I_GY], gz = d[I_GZ];
    var rot = Math.max(0, d[I_ROT] - v.dead);        // rotation totale, bruit retiré
    var env = d[I_ENV], closed = s.closed;

    if (!d[I_VALID]) {                                // main perdue : on s'efface
        if (s.valid) { this.out(1, 0, 300); s.gain = 0; this.event('main perdue'); }
        s.valid = 0;
        this.hist(0);
        return;
    }
    s.valid = 1;

    if (v.mode === 1) {
        // main-bouton : la main qui joue (fermée par défaut, ouverte si porte 2) tient le son,
        // la rotation le fait défiler ; l'autre état de la main le lâche
        var holding = (v.porte === 2) ? (closed === 0) : (closed === 1);
        s.holding = holding ? 1 : 0;
        if (holding) {
            if (v.grille !== 'fixe') {                  // grille : la case est lue à la prise ; muet si pas de son
                if (!s.wasClosed) s.cellOk = this.cellPick() ? 1 : 0;
                if (!s.cellOk) {
                    if (!s.wasClosed) { this.out(1, 0, 50); s.gain = 0; this.event('muet', s.cellState); }
                    s.wasClosed = 1; this.hist(0); return;
                }
            }
            var ax = Math.abs(gx), ay = Math.abs(gy), az = Math.abs(gz), g = gx;
            if (ay >= ax && ay >= az) g = gy; else if (az >= ax && az >= ay) g = gz;
            if (Math.abs(g) > v.dead) s.lastSign = g >= 0 ? 1 : -1;
            var raw = d[I_ROT];
            if (!s.moving && raw > v.dead) s.moving = 1;
            else if (s.moving && raw < v.dead * v.hyst) s.moving = 0;
            var speed = 0;
            if (s.moving) {
                speed = this.speedFor(raw);
                if (speed > 0) {
                    var t = now(), lg = Math.log(speed) / Math.LN2;
                    if (s.smoothLog === null || v.inertie <= 0) s.smoothLog = lg;
                    else {
                        var a = Math.exp(-Math.max(0, t - s.lastT) / v.inertie);
                        s.smoothLog = a * s.smoothLog + (1 - a) * lg;
                    }
                    s.lastT = t;
                    speed = Math.pow(2, s.smoothLog);
                }
            } else {
                s.smoothLog = null;                    // nouveau geste : pas de glissé depuis l'ancien
            }
            if (v.arret === 'volume') {
                if (s.moving && speed > 0) s.lastRate = (v.fixe ? 1 : s.lastSign) * speed;
                this.out(0, s.lastRate, 50);
                this.out(1, s.moving ? 1 : 0, 50);
                s.rate = s.lastRate; s.gain = s.moving ? 1 : 0;
            } else {
                var rate = (v.fixe ? 1 : s.lastSign) * speed;
                this.out(0, rate, 50);
                s.gain = Math.min(1, Math.abs(rate) / 0.15);
                this.out(1, s.gain, 50);
                s.rate = rate;
            }
            if (!s.wasClosed) {
                if (v.relance) this.out(2, 0);
                this.event('saisi');
            }
        } else if (s.wasClosed) {
            if (v.arret !== 'volume') { this.out(0, 0, v.lacher); s.rate = 0; }
            this.out(1, 0, v.lacher);
            s.gain = 0; s.moving = 0;
            this.event('lache');
        }
        s.wasClosed = holding ? 1 : 0;
        this.hist(0);
        return;
    }

    var ok = this.gateOk(closed);
    s.holding = ok ? 1 : 0;

    if (v.mode === 2) {
        // archet : le son tourne en boucle, son volume suit l'enveloppe de rotation
        var active = ok && env > v.onset;
        if (active && !s.wasActive) {
            if (v.grille === 'fixe') this.pickNext();
            else { s.cellOk = this.cellPick() ? 1 : 0; if (!s.cellOk) this.event('muet', s.cellState); }
            if (v.relance) this.out(2, 0);
            this.event('geste'); trig = 1;
        }
        s.gain = (ok && (v.grille === 'fixe' || s.cellOk)) ? env : 0; s.rate = 1;
        this.out(1, s.gain, 40);
        s.wasActive = active ? 1 : 0;
        this.hist(trig);
        return;
    }

    if (v.mode === 3) {
        // déclenchement : un geste de rotation franc lance le son entier
        if (env < v.seuil * 0.5) s.armed = 1;          // hystérésis : il faut redescendre
        if (ok && s.armed && env >= v.seuil && now() - s.lastTrig > 150) {
            s.armed = 0; s.lastTrig = now();
            if (v.grille !== 'fixe' && !this.cellPick()) this.event('muet', s.cellState);
            else {
                if (v.grille === 'fixe') this.pickNext();
                this.out(2, 0);
                this.out(0, 1, 0);
                var gain = Math.max(0.2, Math.min(1, rot / (2 * v.ref)));
                this.out(1, gain, 10);
                s.gain = gain; s.rate = 1;
                this.event('declenche', Math.round(gain * 100) / 100); trig = 1;
            }
        }
        this.hist(trig);
    }
};
Voice.prototype.hist = function (trig) {
    var h = this.s.hist;
    h.push([this.s.env, trig, this.s.raw]);
    if (h.length > 125) h.shift();
};

var VG = new Voice('gauche', 'l', 0), VD = new Voice('droite', 'r', 3), VOICES = [VG, VD];

// ---------------------------------------------------------------- grilles A et B (un son par case)
//
// Position des poignets : /body3d/feat (script 03), valeurs 12-14 (poignet gauche) et 15-17 (poignet droit),
// par rapport au milieu des épaules, en largeurs d'épaules ; X vers la gauche de la personne, Y vers le haut,
// Z vers l'avant ; 24 = valid. La grille est vue comme la personne la voit : u = −X (colonne 1 à sa gauche),
// y vers le haut (ligne 1 en haut). La case est lue au début du geste ; le son reste jusqu'à la fin du geste.
// Case vide, main hors de la grille, position inconnue ou son absent : la voix se tait pour ce geste.

var GRID_MAX = 6;
var POS = { l: { u: 0, y: 0, z: 0, t: -1e9, valid: 0 }, r: { u: 0, y: 0, z: 0, t: -1e9, valid: 0 } };
var POS_MAXAGE = 400;                       // ms : au-delà, la position est considérée comme inconnue
var CELL_MARGIN = 0.12;                     // fraction d'une case : marge aux frontières (hystérésis)

function newGrid() { return { cols: 3, rows: 3, zone: [-1.8, 1.8, -1.8, 1.2], cells: {} }; }
var GRIDS = { a: newGrid(), b: newGrid() };
function gridKey(s) { s = String(s).toLowerCase(); return s === 'a' || s === 'b' ? s : null; }

function bodyData(a) {
    if (typeof a[0] === 'string') a = a.slice(1);           // l'adresse a pu rester devant les valeurs
    if (a.length < 25) return;
    var t = now(), ok = Number(a[24]) ? 1 : 0;
    POS.l = { u: -Number(a[12]), y: Number(a[13]), z: Number(a[14]), t: t, valid: ok };
    POS.r = { u: -Number(a[15]), y: Number(a[16]), z: Number(a[17]), t: t, valid: ok };
    if (UI.page === 'grilles') dirty = true;
}
function posOk(side) { var P = POS[side]; return P.valid && now() - P.t < POS_MAXAGE; }

// case sous la main : { c, r } (à partir de 0, ligne 0 en haut) ou null hors de la grille
function cellAt(gr, u, y, last) {
    var z = gr.zone, w = (z[1] - z[0]) / gr.cols, h = (z[3] - z[2]) / gr.rows;
    if (!(w > 0) || !(h > 0)) return null;
    if (last && last.c < gr.cols && last.r < gr.rows) {      // marge : on reste dans la case précédente près d'une frontière
        var x0 = z[0] + last.c * w, y1 = z[3] - last.r * h;
        if (u >= x0 - CELL_MARGIN * w && u <= x0 + w + CELL_MARGIN * w && y <= y1 + CELL_MARGIN * h && y >= y1 - h - CELL_MARGIN * h) return last;
    }
    if (u < z[0] || u > z[1] || y < z[2] || y > z[3]) return null;
    var c = Math.min(gr.cols - 1, Math.floor((u - z[0]) / w)), r = Math.min(gr.rows - 1, Math.floor((z[3] - y) / h));
    return { c: c, r: r };
}
function cellName(cell) { return cell ? (cell.c + 1) + ',' + (cell.r + 1) : '—'; }
function cellId(gr, cell) { return cell ? gr.cells[cell.c + ',' + cell.r] || null : null; }

// au début d'un geste : choisit le son de la case ; renvoie false si la voix doit se taire
Voice.prototype.cellPick = function () {
    var v = this.v, s = this.s, gr = GRIDS[v.grille], P = POS[this.side];
    if (!gr) return false;
    if (!posOk(this.side)) { s.cellState = 'POSITION INCONNUE'; s.cell = null; return false; }
    var cell = cellAt(gr, P.u, P.y, s.cell && s.cellGrid === v.grille ? s.cell : null);
    s.cell = cell; s.cellGrid = v.grille;
    if (!cell) { s.cellState = 'HORS GRILLE'; return false; }
    var id = cellId(gr, cell);
    if (!id) { s.cellState = 'CASE VIDE'; return false; }
    var i = findSound(id);
    if (i < 0) { s.cellState = SOUNDS.length ? 'INTROUVABLE' : 'NON CHARGÉ'; return false; }
    if (v.sample !== i) { v.sample = i; this.setBuffer(); outlet(6, '/' + this.name + '/sample', i); }
    s.cellState = 'ok';
    this.event('case', v.grille.toUpperCase(), cellName(cell));
    return true;
};

function gridChanged() { PS.unsaved = true; saveStateSoon(); dirty = true; }
function setGridSize(k, cols, rows) {
    var gr = GRIDS[k];
    if (cols !== null) gr.cols = Math.max(1, Math.min(GRID_MAX, Math.floor(Number(cols) || 1)));
    if (rows !== null) gr.rows = Math.max(1, Math.min(GRID_MAX, Math.floor(Number(rows) || 1)));
    gridChanged();
}
function setZone(k, i, val) {
    var z = GRIDS[k].zone, n = Number(val);
    if (isNaN(n)) return;
    z[i] = Math.max(-4, Math.min(4, n));
    gridChanged();
}
function setCell(k, c, r, val) {
    var gr = GRIDS[k], key = c + ',' + r;
    if (val === null || val === undefined || val === 'aucun' || val === 'none' || val === -1) delete gr.cells[key];
    else {
        var i = -1;
        if (typeof val === 'number') i = Math.floor(val);
        else for (var j = 0; j < SOUNDS.length; j++) if (SOUNDS[j].name === String(val) || SOUNDS[j].rel === String(val)) { i = j; break; }
        var id = identOf(i);
        if (!id) { err('grille ' + k.toUpperCase() + ' : son inconnu ' + val); return; }
        gr.cells[key] = id;
    }
    gridChanged();
}
function gridsVals() { return JSON.parse(JSON.stringify(GRIDS)); }
function applyGrids(o) {
    if (!o) return;
    ['a', 'b'].forEach(function (k) {
        var g = o[k];
        if (!g) return;
        var n = newGrid();
        n.cols = Math.max(1, Math.min(GRID_MAX, Math.floor(Number(g.cols) || 3)));
        n.rows = Math.max(1, Math.min(GRID_MAX, Math.floor(Number(g.rows) || 3)));
        if (g.zone && g.zone.length === 4) n.zone = g.zone.map(Number);
        for (var key in (g.cells || {})) if (g.cells[key]) n.cells[key] = legacySnd(g.cells[key]);
        GRIDS[k] = n;
    });
    dirty = true;
}
// signature d'une grille, pour savoir si elle diffère du preset
function gridSig(o) {
    if (!o) return '';
    var out = [];
    ['a', 'b'].forEach(function (k) {
        var g = o[k];
        if (!g) { out.push(k + ':-'); return; }
        var cells = Object.keys(g.cells || {}).sort().map(function (key) { var id = g.cells[key]; return key + '=' + (id.src ? id.src + '/' + id.rel : id.name); });
        out.push(k + ':' + g.cols + 'x' + g.rows + ':' + (g.zone || []).map(function (x) { return Number(x).toFixed(3); }).join(',') + ':' + cells.join(';'));
    });
    return out.join('|');
}

// calibrage : 3 s pour placer une main à un coin et l'autre au coin opposé ; la zone prend les deux poignets
function calibrate(k) {
    UI.calib = { grid: k, t0: now(), dur: 3000 };
    footer('CALIBRAGE DE LA GRILLE ' + k.toUpperCase() + ' : UNE MAIN À UN COIN, L\'AUTRE AU COIN OPPOSÉ…');
    dirty = true;
}
function calibStep() {
    var c = UI.calib;
    if (!c) return;
    dirty = true;
    if (now() - c.t0 < c.dur) return;
    UI.calib = null;
    if (!posOk('l') || !posOk('r')) { err('calibrage impossible : position des mains inconnue (/body3d/feat)'); return; }
    var u0 = Math.min(POS.l.u, POS.r.u), u1 = Math.max(POS.l.u, POS.r.u), y0 = Math.min(POS.l.y, POS.r.y), y1 = Math.max(POS.l.y, POS.r.y);
    if (u1 - u0 < 0.2 || y1 - y0 < 0.2) { err('calibrage : mains trop proches (écarter davantage les deux coins)'); return; }
    GRIDS[c.grid].zone = [u0, u1, y0, y1];
    gridChanged();
    info('grille ' + c.grid.toUpperCase() + ' calibrée : ' + [u0, u1, y0, y1].map(function (x) { return x.toFixed(2); }).join(' '));
}

function gridCmd(k, cmd, a) {
    switch (cmd) {
        case 'colonnes': setGridSize(k, a[0], null); break;
        case 'lignes': setGridSize(k, null, a[0]); break;
        case 'taille': setGridSize(k, a[0], a[1]); break;
        case 'zone': if (a.length >= 4) { for (var i = 0; i < 4; i++) setZone(k, i, a[i]); } break;
        case 'case': setCell(k, Math.floor(Number(a[0])) - 1, Math.floor(Number(a[1])) - 1, a.length > 2 ? (typeof a[2] === 'number' ? a[2] - 1 : a.slice(2).join(' ')) : null); break;
        case 'vider': GRIDS[k].cells = {}; gridChanged(); break;
        case 'calibrer': calibrate(k); break;
        case 'copier': { var o = gridKey(a[0]); if (o && o !== k) { GRIDS[o] = JSON.parse(JSON.stringify(GRIDS[k])); gridChanged(); info('grille ' + k.toUpperCase() + ' copiée dans ' + o.toUpperCase()); } break; }
        default: err('grille : commande inconnue ' + cmd);
    }
}


function voiceOf(s) {
    s = String(s).toLowerCase();
    if (['gauche', 'g', 'l', 'left'].indexOf(s) >= 0) return [VG];
    if (['droite', 'd', 'r', 'right'].indexOf(s) >= 0) return [VD];
    if (['deux', 'both', 'lr', '*', 'tout'].indexOf(s) >= 0) return [VG, VD];
    return null;
}

// ---------------------------------------------------------------- état de l'interface

var UI = {
    theme: 'ambre', bright: 1.0, glow: 0, hits: [], drag: null, edit: null, menu: null,
    footer: { text: '', err: false, t: 0 }, locks: { gauche: {}, droite: {} }, ramps: {}, saveScope: 'deux'
};
var PS = { file: 'defaut', data: { presets: {} }, current: null, undo: null, confirmDel: 0 };
var SELF = this;
var dirty = true;

var THEMES = {
    ambre: { bg: [0.045, 0.035, 0.02], on: [1.0, 0.70, 0.05], mid: [0.62, 0.42, 0.03], ghost: 0.09, frame: [0.30, 0.20, 0.02], alt: [0.35, 0.85, 1.0] },
    vert:  { bg: [0.02, 0.045, 0.03], on: [0.35, 1.0, 0.45], mid: [0.20, 0.60, 0.27], ghost: 0.09, frame: [0.08, 0.28, 0.12], alt: [1.0, 0.80, 0.20] },
    cyan:  { bg: [0.02, 0.04, 0.05], on: [0.35, 0.95, 1.0], mid: [0.20, 0.55, 0.62], ghost: 0.09, frame: [0.07, 0.25, 0.30], alt: [1.0, 0.45, 0.80] }
};
var RED = [1.0, 0.28, 0.2];
var GREEN = [0.3, 1.0, 0.4];
var DIM = 0.32;          // opacité des réglages qui ne servent pas dans le mode choisi

function now() { return Date.now(); }
function T() { return THEMES[UI.theme] || THEMES.ambre; }

// ---------------------------------------------------------------- police 5×7 (reprise de sig_tdparams.js)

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
        '$': '..#..|.####|#.#..|.###.|..#.#|####.|..#..', '@': '.###.|#...#|#.###|#.#.#|#.###|#....|.###.',
        '▲': '.....|.....|..#..|.###.|#####|.....|.....', '▼': '.....|.....|#####|.###.|..#..|.....|.....',
        '↑': '..#..|.###.|#.#.#|..#..|..#..|..#..|.....', '↓': '.....|..#..|..#..|..#..|#.#.#|.###.|..#..'
    };
    for (var k in src) {
        var rows = src[k].split('|'), pts = [];
        for (var r = 0; r < 7; r++) for (var c = 0; c < 5; c++) if (rows[r].charAt(c) === '#') pts.push([c, r]);
        F[k] = pts;
    }
})();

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
function dmCols(s) { return normText(s).length * 6 - 1; }

function dmText(g, s, x, y, pitch, col, maxw, alpha) {
    var t = normText(s);
    if (maxw) {
        var minp = Math.max(1.0, pitch * 0.72);
        while (t.length * 6 * pitch > maxw && pitch > minp) pitch *= 0.94;
        var maxc = Math.floor((maxw + pitch) / (6 * pitch));
        if (t.length > maxc) t = t.substring(0, Math.max(0, maxc - 1)) + '…';
    }
    var d = pitch * 0.82, al = alpha === undefined ? 1 : alpha;
    if (col !== T().bg) al *= UI.bright;
    g.set_source_rgba(col[0], col[1], col[2], al);
    for (var i = 0; i < t.length; i++) {
        var ch = t.charAt(i), mk = null;
        if (ACC[ch]) { mk = MARKS[ACC[ch][1]]; ch = ACC[ch][0]; }
        var pts = F[ch] || F['?'];
        var ox = x + i * 6 * pitch;
        for (var p = 0; p < pts.length; p++) g.rectangle(ox + pts[p][0] * pitch, y + pts[p][1] * pitch, d, d);
        if (mk) for (var m = 0; m < mk.length; m++) g.rectangle(ox + mk[m][0] * pitch, y + mk[m][1] * pitch, d, d);
    }
    g.fill();
    return t.length * 6 * pitch;
}

// ---------------------------------------------------------------- 7 segments (repris de sig_tdparams.js)

var SEG = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc',
    '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '', 'E': 'adefg', 'r': 'eg', 'o': 'cdeg',
    'n': 'ceg', 'F': 'aefg', 'L': 'def', 'P': 'abefg', 'A': 'abcefg', 'U': 'bcdef', 'H': 'bcefg', '_': 'd', '+': 'g'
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

function Rec() { this.r = []; }
Rec.prototype.rectangle = function (x, y, w, h) { this.r.push([x, y, w, h]); };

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

function paintLit(g, rects, col, alpha) {
    if (!rects.length) return;
    var layers = GLOW[UI.glow] || [];
    for (var l = 0; l < layers.length; l++) {
        var e = layers[l][0];
        g.set_source_rgba(col[0], col[1], col[2], layers[l][1] * alpha);
        for (var i = 0; i < rects.length; i++) { var r = rects[i]; g.rectangle_rounded(r[0] - e, r[1] - e, r[2] + 2 * e, r[3] + 2 * e, 2 * e, 2 * e); }
        g.fill();
    }
    g.set_source_rgba(col[0], col[1], col[2], alpha);
    for (var j = 0; j < rects.length; j++) { var q = rects[j]; g.rectangle(q[0], q[1], q[2], q[3]); }
    g.fill();
}

// nombre aligné sur la virgule : INT cases avant, DEC après ; partie décimale plus sombre
var INT = 4, DEC = 3;
function segNumber(g, val, dec, x, y, w, h, a, col) {
    var th = T(), s = Number(val).toFixed(dec), neg = s.charAt(0) === '-';
    col = col || th.on;
    if (neg) s = s.substring(1);
    var parts = s.split('.'), ip = parts[0], fp = parts[1] || '';
    if (ip.length + (neg ? 1 : 0) > INT || fp.length > DEC) return false;
    if (neg) ip = '-' + ip;
    var dw = h * 0.5, gap = h * 0.22, t = Math.max(1.2, h * 0.11), dpw = Math.max(3, h * 0.28);
    var total = (INT + DEC) * (dw + gap) + dpw;
    var x0 = x + w - total, xdp = x0 + INT * (dw + gap);
    g.set_source_rgba(col[0], col[1], col[2], th.ghost * a);
    for (var k = 0; k < INT + DEC; k++) {
        var cx = k < INT ? x0 + k * (dw + gap) : xdp + dpw + (k - INT) * (dw + gap);
        segPath(g, 'abcdefg', cx, y, dw, h, t);
    }
    var ds = dpw * 0.8, dpx = xdp - gap + (gap + dpw - ds) / 2;
    g.rectangle(dpx, y + h - ds, ds, ds);
    g.fill();
    var ri = new Rec();
    for (var i = 0; i < ip.length; i++) {
        var cxi = x0 + (INT - ip.length + i) * (dw + gap);
        segPath(ri, SEG[ip.charAt(i)] !== undefined ? SEG[ip.charAt(i)] : 'g', cxi, y, dw, h, t);
    }
    if (dec > 0) ri.rectangle(dpx, y + h - ds, ds, ds);
    paintLit(g, ri.r, col, UI.bright * a);
    var rf = new Rec();
    for (var j = 0; j < fp.length; j++) segPath(rf, SEG[fp.charAt(j)], xdp + dpw + j * (dw + gap), y, dw, h, t);
    paintLit(g, rf.r, col, UI.bright * 0.5 * a);
    return true;
}

function segText(g, str, x, y, w, h, col, ndig, a) {
    a = a === undefined ? 1 : a;
    var cells = [];
    for (var i = 0; i < str.length; i++) {
        var ch = str.charAt(i);
        if (ch === '.' && cells.length) { cells[cells.length - 1].dp = true; continue; }
        cells.push({ ch: ch, dp: false });
    }
    ndig = Math.max(ndig || cells.length, cells.length);
    var dw = h * 0.5, gap = h * 0.22, t = Math.max(1.2, h * 0.11);
    var x0 = x + w - ndig * (dw + gap), th = T();
    for (var k = 0; k < ndig; k++) {
        var cx = x0 + k * (dw + gap);
        g.set_source_rgba(col[0], col[1], col[2], th.ghost * a);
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
    paintLit(g, rc.r, col, UI.bright * a);
}

// ---------------------------------------------------------------- valeurs

function fmt(p, v) {
    if (p.kind === 'num') return Number(v).toFixed(p.dec);
    if (p.kind === 'toggle') return v ? 'on' : 'off';
    return String(v);
}
function semis(r) { return 12 * Math.log(r) / Math.LN2; }
function stStr(r) {
    if (!(r > 0)) return '—';
    var s = semis(r);
    return (s >= 0 ? '+' : '') + s.toFixed(1) + ' DT';
}

// convertit une valeur reçue (message, preset, saisie) ; renvoie undefined si elle est refusée.
// Mêmes règles que vimu_voice.js 0.4 : seules les bornes de l'ancien code s'appliquent (les barres
// n'affichent que leur plage, mais un message ou un preset peut aller au-delà, comme avant).
var LO = { dead: 0, vmin: 0, vmax: 0.01, rotmax: 1, ref: 1, inertie: 0, lacher: 0 };
var UNIT = { hyst: 1, onset: 1, seuil: 1 };
function norm(p, val) {
    var n = Number(val);
    if (p.kind === 'num') {
        if (typeof val !== 'number' && isNaN(n)) return undefined;
        if (UNIT[p.n]) return Math.max(0, Math.min(1, n));
        return Math.max(LO[p.n], n);
    }
    if (p.kind === 'toggle') return val ? 1 : 0;                                   // comme « v ? 1 : 0 »
    if (p.kind === 'mode') return Math.max(1, Math.min(3, Math.floor(n)));         // comme mode()
    if (p.n === 'porte') return Math.max(0, Math.min(2, Math.floor(n)));           // comme porte
    if (p.n === 'courbe') return (val === 'lin' || val === 0) ? 'lin' : 'oct';     // comme courbe
    if (p.n === 'arret') return (val === 'volume' || val === 1) ? 'volume' : 'vitesse';
    if (p.n === 'grille') { var gs = String(val).toLowerCase(); return gs === 'a' || n === 1 ? 'a' : (gs === 'b' || n === 2 ? 'b' : (gs === 'fixe' || n === 0 ? 'fixe' : undefined)); }
    if (p.n === 'capteur') return String(val) === 'index' || n === 1 ? 'index' : 'palm';
    if (p.kind === 'sample') {
        if (typeof val !== 'number' && isNaN(n)) { var i = NAMES.indexOf(String(val)); return i < 0 ? undefined : i; }
        return Math.max(0, Math.floor(n));                                         // comme setBuffer()
    }
    return undefined;
}

// source : ui | msg | preset | copy | init | ramp
function setVal(voice, p, val, source) {
    var locked = !!UI.locks[voice.name][p.n];
    if (locked && source !== 'ui' && source !== 'init') return false;
    if (locked && source === 'ui') { footer(voice.name + '/' + p.n + ' EST VERROUILLÉ (CLIQUER SUR LE CADENAS)', true); return false; }
    var v = norm(p, val);
    if (v === undefined) { err('valeur refusée : /' + voice.name + '/' + p.n + ' ' + val); return false; }
    var changed = voice.v[p.n] !== v;
    voice.v[p.n] = v;
    if (changed || source === 'init' || (source === 'msg' && (p.n === 'mode' || p.n === 'sample'))) voice.apply(p.n);
    if (p.n === 'sample' && (source === 'ui' || source === 'msg')) { voice.snd = identOf(v); setNoSnd(voice, 0, voice.snd ? 'ok' : ''); }
    if (changed) {
        outlet(6, '/' + voice.name + '/' + p.n, v);
        saveStateSoon();
        if (source === 'ui' || source === 'msg' || source === 'ramp' || source === 'copy') PS.unsaved = true;
    }
    dirty = true;
    return true;
}

function valOf(voice, n) { return voice.v[n]; }

// ---------------------------------------------------------------- messages

function footer(s, isErr) { UI.footer = { text: s, err: !!isErr, t: now() }; dirty = true; }
function info(s) { post('vimu_panel : ' + s + '\n'); outlet(7, 'info', s); footer(s); }
function err(s) { post('vimu_panel : ' + s + '\n'); outlet(7, 'error', s); footer(s, true); }

function anything() {
    var a = arrayfromargs(arguments), m = messagename;
    if (m.indexOf('/vimu/') === 0) {
        var mt = m.match(/^\/vimu\/([lr])_(palm|index)$/);
        if (!mt) return;
        for (var i = 0; i < 2; i++) {
            var vo = VOICES[i];
            if (vo.side === mt[1] && vo.v.capteur === mt[2]) vo.data(a);
        }
        return;
    }
    if (m === 'gauche' || m === 'droite') {
        var vv = m === 'gauche' ? VG : VD;
        if (a.length > I_VALID && typeof a[0] === 'number') { vv.data(a); return; }
        if (a.length) { control('/' + m + '/' + a[0], a.slice(1)); return; }
        return;
    }
    if (m === 'sons') {
        var sub = String(a[0]);
        if (sub === 'clear') { NAMES = []; COUNT = -1; }
        else if (sub === 'append') NAMES.push(a.slice(1).join(' '));
        else if (sub === 'count') COUNT = Math.max(0, Math.floor(Number(a[1]) || 0));
        dirty = true;
        return;
    }
    if (m === 'drop') { dropped(a.join(' ')); return; }
    if (m === '/body3d/feat' || m === 'body3d') { bodyData(a); return; }
    if (m === 'count') { COUNT = Math.max(0, Math.floor(Number(a[0]) || 0)); dirty = true; return; }
    if (m === 'buf') { BUF = String(a[0]); VG.setBuffer(); VD.setBuffer(); return; }
    if (m.charAt(0) === '/') { control(m, a); return; }
    if (PBY[m]) { setBoth(m, a); return; }
    post('vimu_panel : message inconnu ' + m + '\n');
}

function setBoth(n, a) { for (var i = 0; i < 2; i++) parCmd(VOICES[i], PBY[n], a); }

function control(addr, a) {
    var parts = addr.split('/').filter(function (x) { return x !== ''; });
    if (!parts.length) return;
    if (parts[0] === 'preset') { presetCmd(parts[1], a); return; }
    if (parts[0] === 'dump') { dump(); return; }
    if (parts[0] === 'copy') { copyVoice(a[0], a[1]); return; }
    if (parts[0] === 'banque') { bankCmd(parts[1], a); return; }
    if (parts[0] === 'grille') { var gk = gridKey(parts[1]); if (gk) gridCmd(gk, parts[2], a); else err('grille a ou b : ' + addr); return; }
    if (parts[0] === 'page') { UI.page = String(a[0]) === 'grilles' ? 'grilles' : 'jeu'; dirty = true; return; }
    if (parts[0] === 'lieux') { lieuxCmd(parts[1], a); return; }
    var vs = voiceOf(parts[0]);
    if (!vs) { err('adresse inconnue : ' + addr); return; }
    var p = PBY[parts[parts.length - 1]];
    if (!p) { err('réglage inconnu : ' + addr); return; }
    for (var i = 0; i < vs.length; i++) parCmd(vs[i], p, a);
}

function parCmd(voice, p, a) {
    var cmd = a.length ? a[0] : 'get', addr = '/' + voice.name + '/' + p.n;
    if (cmd === 'get') { outlet(6, addr, voice.v[p.n]); return; }
    if (cmd === 'default') { setVal(voice, p, p.def, 'msg'); return; }
    if (cmd === 'lock' || cmd === 'unlock') {
        UI.locks[voice.name][p.n] = cmd === 'lock'; saveStateSoon(); dirty = true; return;
    }
    if (cmd === 'stop') { delete UI.ramps[addr]; return; }
    if (cmd === 'ramp') {
        if (p.kind !== 'num') { err('ramp : ' + addr + " n'est pas un nombre"); return; }
        if (UI.locks[voice.name][p.n]) return;
        UI.ramps[addr] = { voice: voice, p: p, from: Number(voice.v[p.n]), to: Number(a[1]), t0: now(), ms: Math.max(1, Number(a[2]) || 0) };
        return;
    }
    delete UI.ramps[addr];
    setVal(voice, p, a.length > 1 && p.kind === 'sample' ? a.join(' ') : cmd, 'msg');
}

function stepRamps() {
    var t = now();
    for (var k in UI.ramps) {
        var r = UI.ramps[k], f = Math.min(1, (t - r.t0) / r.ms);
        setVal(r.voice, r.p, r.from + (r.to - r.from) * f, 'ramp');
        if (f >= 1) delete UI.ramps[k];
    }
}

function copyVoice(from, to) {
    var a = voiceOf(from), b = voiceOf(to);
    if (!a || !b || a.length !== 1 || b.length !== 1 || a[0] === b[0]) { err('copy gauche droite, ou copy droite gauche'); return; }
    for (var i = 0; i < PARS.length; i++) {
        var p = PARS[i];
        if (!NOCOPY[p.n]) setVal(b[0], p, a[0].v[p.n], 'copy');
    }
    info('réglages copiés : ' + a[0].name + ' → ' + b[0].name);
}

function dump() {
    post('vimu_panel3.js ' + VERSION + ' · ' + VDATE + ' · presets ' + PS.file + (PS.current ? ' · ' + PS.current : '') + '\n');
    for (var i = 0; i < 2; i++) {
        var vo = VOICES[i], l = [];
        for (var j = 0; j < PARS.length; j++) {
            var p = PARS[j];
            l.push(p.n + ' ' + fmt(p, vo.v[p.n]) + (UI.locks[vo.name][p.n] ? ' (verrou)' : ''));
            outlet(6, '/' + vo.name + '/' + p.n, vo.v[p.n]);
        }
        post('  ' + vo.name + ' : ' + l.join(' · ') + '\n');
        var s = vo.s;
        post('  ' + vo.name + ' état : valide ' + s.valid + ' · tient ' + s.wasClosed + ' · actif ' + s.wasActive +
             ' · armé ' + s.armed + ' · sens ' + s.lastSign + ' · en mouvement ' + s.moving + ' · ' + s.hz + ' Hz\n');
    }
}

function version() { info('vimu_panel.js ' + VERSION + ' · ' + VDATE); }
function theme(name) { if (THEMES[name]) { UI.theme = name; saveStateSoon(); dirty = true; } }
function brightness(v) { UI.bright = Math.max(0.2, Math.min(1, Number(v) || 1)); saveStateSoon(); dirty = true; }
function glow(v) { UI.glow = Math.max(0, Math.min(7, Math.round(Number(v) || 0))); saveStateSoon(); dirty = true; }
function list() { }   // une liste sans voix est ignorée (utiliser gauche … / droite … ou /vimu/…)

// ---------------------------------------------------------------- horloge : rampes, cadence, dessin

var lastSec = now(), lastDraw = 0;
var tick = new Task(function () {
    var t = now();
    stepRamps();
    calibStep();
    if (t - lastSec >= 1000) {
        for (var i = 0; i < 2; i++) { VOICES[i].s.hz = Math.round(VOICES[i].s.n * 1000 / (t - lastSec)); VOICES[i].s.n = 0; }
        lastSec = t; dirty = true;
    }
    if (dirty || t - lastDraw > 500) { dirty = false; lastDraw = t; mgraphics.redraw(); }
}, this);
tick.interval = 40;
tick.repeat();

// ---------------------------------------------------------------- fichiers

var CFG_NAME = 'vimu_panel_config.json';

function folder() {
    var fp = '';
    try { fp = SELF.patcher.filepath; } catch (e) { }
    if (!fp) { try { fp = patcher.filepath; } catch (e2) { } }
    if (!fp) return null;
    return fp.substring(0, fp.lastIndexOf('/') + 1);
}
function fileExists(path) {
    try { var f = new File(path, 'read'); var ok = f.isopen; f.close(); return ok; } catch (e) { return false; }
}
function readJSON(path) {
    if (!fileExists(path)) return null;
    try { var d = new Dict(); d.import_json(path); return JSON.parse(d.stringify()); }
    catch (e) { post('vimu_panel : lecture impossible ' + path + ' (' + e + ')\n'); return null; }
}
function writeJSON(path, obj) {
    try { var d = new Dict(); d.parse(JSON.stringify(obj)); d.export_json(path); return true; }
    catch (e) { err('écriture impossible : ' + path + ' (' + e + ')'); return false; }
}
function cleanName(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9_\-]+/g, '_').replace(/^_+|_+$/g, '') || 'defaut';
}
function presetPath(name) { var f = folder(); return f ? f + 'presets/vimu_presets_' + name + '.json' : null; }

function voiceVals(voice) {
    var o = {};
    for (var i = 0; i < PARS.length; i++) o[PARS[i].n] = voice.v[PARS[i].n];
    var id = voice.snd || identOf(voice.v.sample);
    if (id) o.son = id;
    return o;
}

// état courant et préférences, enregistrés 1,5 s après le dernier changement
function saveState() {
    var f = folder();
    if (!f) return;
    writeJSON(f + CFG_NAME, {
        version: VERSION, presets_file: PS.file, preset: PS.current || '', theme: UI.theme, brightness: UI.bright,
        glow: UI.glow, save_scope: UI.saveScope, locks: UI.locks, lieux: LIEUX, glisser: DROPMODE,
        gauche: voiceVals(VG), droite: voiceVals(VD), grilles: gridsVals(), page: UI.page || 'jeu', grille_vue: UI.gridSel || 'a'
    });
}
var stateTask = new Task(function () { saveState(); }, this);
function saveStateSoon() { stateTask.cancel(); stateTask.schedule(1500); }

function applyVals(voice, o, source) {
    for (var i = 0; i < PARS.length; i++) {
        var p = PARS[i];
        if (o[p.n] === undefined) continue;
        if (p.n === 'mode' || (p.n === 'sample' && o.son !== undefined)) continue;
        setVal(voice, p, o[p.n], source);
        if (p.n === 'sample') voice.snd = identOf(voice.v.sample);
    }
    if (o.son !== undefined) {                                           // le son par son identité
        voice.snd = legacySnd(o.son);
        resolveVoice(voice);
    }
    if (o.mode !== undefined) setVal(voice, PBY.mode, o.mode, source);   // le mode en dernier (remise à zéro de la voix)
}

function loadState() {
    var f = folder();
    if (!f) { err('patch non enregistré : presets et dernier état indisponibles'); initVoices(); return; }
    var c = readJSON(f + CFG_NAME);
    if (c) {
        if (THEMES[c.theme]) UI.theme = c.theme;
        if (c.brightness) UI.bright = Math.max(0.2, Math.min(1, Number(c.brightness)));
        if (c.glow !== undefined) UI.glow = Math.max(0, Math.min(7, Math.round(Number(c.glow) || 0)));
        if (['gauche', 'droite', 'deux'].indexOf(c.save_scope) >= 0) UI.saveScope = c.save_scope;
        if (c.locks) for (var vn in UI.locks) if (c.locks[vn]) for (var pn in c.locks[vn]) UI.locks[vn][pn] = !!c.locks[vn][pn];
        if (c.lieux && c.lieux.length !== undefined) LIEUX = c.lieux.map(String);
        if (c.glisser === 'ajouter' || c.glisser === 'remplacer') DROPMODE = c.glisser;
    }
    scanPoly();                                    // sons déjà dans polybuffer~ (par exemple après un rechargement du script)
    loadPresetFile((c && c.presets_file) || 'defaut', true);
    if (c && c.gauche) applyVals(VG, c.gauche, 'init');
    if (c && c.droite) applyVals(VD, c.droite, 'init');
    if (c && c.grilles) applyGrids(c.grilles);
    if (c && c.page === 'grilles') UI.page = 'grilles';
    if (c && gridKey(c.grille_vue)) UI.gridSel = gridKey(c.grille_vue);
    initVoices();
    resolveAll();
    if (c && c.preset && PS.data.presets[c.preset]) PS.current = c.preset;
    var st = bankState();
    info('vimu_panel ' + VERSION + (c ? ' · dernier état rechargé' : ' · réglages par défaut') +
         (BANK.sources.length ? ' · banque ' + st : ''));
}
function initVoices() { for (var i = 0; i < 2; i++) { VOICES[i].setBuffer(); VOICES[i].resetMode(); } }
var initTask = new Task(function () { loadState(); }, this);
initTask.schedule(200);
function loadbang() { }   // l'état est rechargé 200 ms après le chargement du script

function loadPresetFile(name, create) {
    name = cleanName(name);
    var path = presetPath(name);
    if (!path) { err('patch non enregistré : impossible d\'ouvrir les presets'); return; }
    var d = readJSON(path);
    if (!d) {
        if (!create && name !== 'defaut') { err('fichier introuvable : presets/vimu_presets_' + name + '.json'); return; }
        d = { presets: {} };
        if (!writeJSON(path, d)) { err('créer le dossier « presets » à côté du patch'); }
    }
    if (!d.presets) d.presets = {};
    PS.file = name; PS.data = d; PS.current = null; PS.undo = null;
    var bk = d.banque || {};
    BANK = { sources: (bk.sources || []).filter(function (x) { return x && x.path; }), sub: bk.sub === undefined ? 1 : (Number(bk.sub) ? 1 : 0) };
    BANK.sources.forEach(function (x, i) { if (!x.id) x.id = 'd' + (i + 1); if (!x.name) x.name = baseName(x.path); if (!x.kind) x.kind = 'dir'; });
    resolveSources();
    resolveAll();
    saveStateSoon();
    var st = bankState();
    footer('PIÈCE ' + name.toUpperCase() + ' · ' + Object.keys(d.presets).length + ' PRESETS' +
           (BANK.sources.length ? ' · BANQUE ' + st.toUpperCase() + (st === 'non chargée' ? ' : CLIQUER SUR CHARGER' : '') : ''), st === 'non chargée');
    if (BANK.sources.length && st === 'non chargée') outlet(7, 'banque', 'non_chargee', BANK.sources.length);
}

function presetFiles() {
    var list = [];
    try {
        var f = folder(), fo = new Folder(f + 'presets');
        fo.typelist = [];
        while (!fo.end) {
            var mt = String(fo.filename).match(/^vimu_presets_([a-z0-9_\-]+)\.json$/);
            if (mt) list.push(mt[1]);
            fo.next();
        }
        fo.close();
    } catch (e) { }
    if (list.indexOf(PS.file) < 0) list.push(PS.file);
    return list.sort();
}
function writePresets() { var p = presetPath(PS.file); if (!p) return; PS.data.banque = { sources: BANK.sources, sub: BANK.sub }; writeJSON(p, PS.data); }

// ---------------------------------------------------------------- presets

function isNumStr(s) { return /^\s*\d+(\.\d)?\s*$/.test(String(s)); }
function numStr(n) { return (Math.round(n * 10) % 10) ? n.toFixed(1) : String(Math.round(n)); }
function numOf(name) { var e = PS.data.presets[name]; return e && e.num !== undefined && e.num !== null && e.num !== '' ? Number(e.num) : null; }
function numbered() {
    return Object.keys(PS.data.presets).filter(function (k) { return numOf(k) !== null; })
        .sort(function (a, b) { return numOf(a) - numOf(b); });
}
function presetByNum(n) {
    var l = numbered();
    for (var i = 0; i < l.length; i++) if (Math.abs(numOf(l[i]) - n) < 1e-6) return l[i];
    return null;
}
function sortedNames() {
    var others = Object.keys(PS.data.presets).filter(function (k) { return numOf(k) === null; })
        .sort(function (a, b) { return a.toLowerCase() < b.toLowerCase() ? -1 : 1; });
    return numbered().concat(others);
}
function scopeOf(e) { return e.gauche && e.droite ? 'G+D' : (e.gauche ? 'G' : 'D'); }
function labelOf(name) { var n = numOf(name); return (n !== null ? numStr(n) + ' · ' : '') + name; }

function presetVal(voice, n) {
    if (!PS.current) return undefined;
    var e = PS.data.presets[PS.current];
    return e && e[voice.name] ? e[voice.name][n] : undefined;
}
function isModified(voice, p) {
    var pv = presetVal(voice, p.n);
    if (pv === undefined) return false;
    var v = voice.v[p.n];
    if (typeof v === 'number' && typeof pv === 'number') return Math.abs(v - pv) > 1e-6 * Math.max(1, Math.abs(v));
    return String(v) !== String(pv);
}

function savePreset(name, scope) {
    name = String(name || '').replace(/^\s+|\s+$/g, '');
    if (!name) { err('preset sans nom'); return; }
    scope = scope || UI.saveScope;
    if (['gauche', 'droite', 'deux'].indexOf(scope) < 0) { err('portée : gauche, droite ou deux'); return; }
    var old = PS.data.presets[name], e = { saved: new Date().toISOString().substring(0, 16) };
    if (old && old.num !== undefined) e.num = old.num;
    if (scope !== 'droite') e.gauche = voiceVals(VG);
    if (scope !== 'gauche') e.droite = voiceVals(VD);
    e.grilles = gridsVals();
    PS.data.presets[name] = e; PS.current = name; PS.unsaved = false;
    writePresets(); saveStateSoon();
    info('preset « ' + name + ' » enregistré (' + scopeOf(e) + ')');
}

// ---------------------------------------------------------------- sécurité : réglages non sauvés

function sameSnd(a, b) {
    if (!a && !b) return true;
    if (!a || !b) return false;
    if (a.src && b.src) return a.src === b.src && a.rel === b.rel;
    return String(a.name).replace(/^append\s+/, '') === String(b.name).replace(/^append\s+/, '');
}
// null si rien n'est perdu, sinon une phrase pour la fenêtre de confirmation
function unsavedInfo() {
    var e = PS.current ? PS.data.presets[PS.current] : null;
    if (e) {
        var diff = [];
        VOICES.forEach(function (v) {
            var o = e[v.name];
            if (!o) return;
            for (var i = 0; i < PARS.length; i++) {
                var pr = PARS[i], pv = o[pr.n];
                if (pv === undefined || pr.n === 'sample') continue;
                var cv = v.v[pr.n];
                var d = (typeof cv === 'number' && typeof pv === 'number') ? Math.abs(cv - pv) > 1e-6 * Math.max(1, Math.abs(cv)) : String(cv) !== String(pv);
                if (d && diff.indexOf(v.name) < 0) diff.push(v.name);
            }
            if (o.son !== undefined && !sameSnd(legacySnd(o.son), v.snd || identOf(v.v.sample)) && diff.indexOf(v.name) < 0) diff.push(v.name);
        });
        if (e.grilles && gridSig(e.grilles) !== gridSig(GRIDS)) diff.push('grilles');
        return diff.length ? 'RÉGLAGES MODIFIÉS (' + diff.join(', ').toUpperCase() + ') DEPUIS LE PRESET « ' + PS.current + ' »' : null;
    }
    return PS.unsaved ? 'RÉGLAGES MODIFIÉS, PAS ENCORE SAUVÉS DANS UN PRESET' : null;
}
// gestes à la souris seulement : les messages du patch ne sont jamais bloqués (ni le futur mode concert)
function guard(what, action) {
    var u = UI.concert ? null : unsavedInfo();
    if (!u) { action(); return; }
    UI.confirm = { text: u, what: what, action: action };
    dirty = true;
}
function confirmClick(t) {
    var c = UI.confirm;
    UI.confirm = null;
    if (!c) return;
    if (t === 'cf_go') c.action();
    else if (t === 'cf_save') {
        var e = PS.current ? PS.data.presets[PS.current] : null;
        if (e) { savePreset(PS.current, e.gauche && e.droite ? 'deux' : (e.gauche ? 'gauche' : 'droite')); c.action(); }
        else { UI.after = c.action; startNameEdit('save', ''); }
    }
    else footer('ANNULÉ');
    dirty = true;
}
function drawConfirm(g) {
    var th = T(), c = UI.confirm, w = Math.min(640, L.W - 40), h = 128, x = (L.W - w) / 2, y = (L.H - h) / 2;
    UI.hits.push({ x: 0, y: 0, w: L.W, h: L.H, type: 'cf_bg' });
    fillRect(g, 0, 0, L.W, L.H, th.bg, 0.55);
    fillRect(g, x, y, w, h, th.bg, 1);
    frame(g, x, y, w, h, RED, 2);
    dmText(g, 'ATTENTION', x + 16, y + 14, 2.0, RED);
    dmText(g, c.text, x + 16, y + 40, 1.4, th.on, w - 32);
    dmText(g, 'AVANT DE ' + c.what, x + 16, y + 58, 1.4, th.mid, w - 32);
    var bw = (w - 32 - 2 * 10) / 3, by = y + h - 36;
    button(g, x + 16, by, bw, 24, PS.current ? 'SAUVER ET CONTINUER' : 'SAUVER (NOM)…', 'cf_save', true, true);
    button(g, x + 16 + bw + 10, by, bw, 24, 'CONTINUER SANS SAUVER', 'cf_go', false, true);
    button(g, x + 16 + 2 * (bw + 10), by, bw, 24, 'ANNULER', 'cf_cancel', false, true);
}

function recallPreset(key) {
    var name = String(key);
    if (!PS.data.presets[name] && isNumStr(key)) name = presetByNum(Number(key)) || name;
    var e = PS.data.presets[name];
    if (!e) { err('preset inconnu : ' + key); return; }
    PS.undo = { gauche: voiceVals(VG), droite: voiceVals(VD), grilles: gridsVals(), current: PS.current };
    if (e.grilles) applyGrids(e.grilles);
    if (e.gauche) applyVals(VG, e.gauche, 'preset');
    if (e.droite) applyVals(VD, e.droite, 'preset');
    PS.current = name; PS.unsaved = false;
    saveStateSoon();
    footer('PRESET ' + labelOf(name) + ' (' + scopeOf(e) + ')');
    outlet(7, 'preset', name);
}

function undoRecall() {
    if (!PS.undo) { footer('RIEN À ANNULER'); return; }
    var u = PS.undo; PS.undo = null;
    applyVals(VG, u.gauche, 'preset'); applyVals(VD, u.droite, 'preset'); if (u.grilles) applyGrids(u.grilles);
    PS.current = u.current;
    footer('RAPPEL ANNULÉ');
}

function deletePreset(name) {
    if (!PS.data.presets[name]) { err('preset inconnu : ' + name); return; }
    delete PS.data.presets[name];
    if (PS.current === name) PS.current = null;
    writePresets(); info('preset « ' + name + ' » supprimé');
}

function renamePreset(oldn, newn) {
    newn = String(newn || '').replace(/^\s+|\s+$/g, '');
    if (!PS.data.presets[oldn] || !newn) { err('renommer : preset ou nom manquant'); return; }
    if (PS.data.presets[newn]) { err('le preset « ' + newn + ' » existe déjà'); return; }
    PS.data.presets[newn] = PS.data.presets[oldn]; delete PS.data.presets[oldn];
    if (PS.current === oldn) PS.current = newn;
    writePresets(); saveStateSoon(); info('preset renommé : ' + newn);
}

function setNumber(name, v) {
    var e = PS.data.presets[name];
    if (!e) { err('preset inconnu : ' + name); return; }
    if (v === 'none' || v === '' || v === undefined) { delete e.num; writePresets(); footer(name + ' : SANS NUMÉRO'); return; }
    if (!isNumStr(v)) { err('numéro : un nombre à une décimale au plus'); return; }
    var n = Number(v), other = presetByNum(n);
    if (other && other !== name) { err('le numéro ' + numStr(n) + ' est déjà pris par « ' + other + ' »'); return; }
    e.num = n; writePresets(); footer(name + ' : N° ' + numStr(n));
}

function stepPreset(dir) {
    var l = numbered();
    if (!l.length) { footer('AUCUN PRESET NUMÉROTÉ'); return; }
    var i = PS.current ? l.indexOf(PS.current) : -1;
    if (i < 0) { recallPreset(dir > 0 ? l[0] : l[l.length - 1]); return; }
    var j = i + dir;
    if (j < 0 || j >= l.length) { footer(dir > 0 ? 'DERNIER PRESET' : 'PREMIER PRESET'); return; }
    recallPreset(l[j]);
}

function presetCmd(cmd, a) {
    switch (cmd) {
        case 'save': savePreset(a[0], a[1]); break;
        case 'recall': recallPreset(a[0]); break;
        case 'undo': undoRecall(); break;
        case 'delete': deletePreset(String(a[0])); break;
        case 'rename': renamePreset(String(a[0]), a[1]); break;
        case 'number': setNumber(String(a[0]), a.length > 1 ? String(a[1]) : 'none'); break;
        case 'next': stepPreset(1); break;
        case 'prev': stepPreset(-1); break;
        case 'list': sortedNames().forEach(function (n) { outlet(7, 'preset', labelOf(n), scopeOf(PS.data.presets[n])); }); break;
        case 'file': loadPresetFile(a[0], true); break;
        case 'scope': if (['gauche', 'droite', 'deux'].indexOf(String(a[0])) >= 0) { UI.saveScope = String(a[0]); saveStateSoon(); } break;
        default: err('preset : commande inconnue ' + cmd);
    }
    dirty = true;
}

// ---------------------------------------------------------------- clavier

function typed(code) {
    code = Number(code);
    if (UI.menu) { menuKey(code); return; }
    var e = UI.edit;
    if (!e) return;
    if (e.kind === 'name') {
        if (code === 13 || code === 3) {
            UI.edit = null;
            if (e.mode === 'save') { savePreset(e.buf, UI.saveScope); if (UI.after && PS.current) { var af = UI.after; UI.after = null; af(); } }
            else if (e.mode === 'rename') renamePreset(PS.current, e.buf);
            else if (e.mode === 'file') loadPresetFile(e.buf, true);
        } else if (code === 27) { UI.edit = null; UI.after = null; footer(''); }
        else if (code === 8 || code === 127) e.buf = e.buf.slice(0, -1);
        else if (code >= 32 && code < 127) e.buf += String.fromCharCode(code);
    } else if (e.kind === 'num') {
        if (code === 13 || code === 3) { UI.edit = null; setNumber(e.name, e.buf === '' ? 'none' : e.buf); }
        else if (code === 27) UI.edit = null;
        else if (code === 8 || code === 127) e.buf = e.buf.slice(0, -1);
        else if ((code >= 48 && code <= 57) || code === 46) e.buf += String.fromCharCode(code);
    } else if (e.kind === 'value') {
        if (code === 13 || code === 3) {
            UI.edit = null;
            if (e.buf !== '' && !setVal(e.voice, e.p, Number(e.buf), 'ui')) footer('VALEUR REFUSÉE', true);
        } else if (code === 27) UI.edit = null;
        else if (code === 8 || code === 127) e.buf = e.buf.slice(0, -1);
        else if (code >= 32 && code < 127 && '0123456789.-'.indexOf(String.fromCharCode(code)) >= 0) e.buf += String.fromCharCode(code);
    }
    dirty = true;
}

function startNameEdit(mode, buf) {
    UI.edit = { kind: 'name', mode: mode, buf: buf || '' };
    footer(mode === 'file' ? 'NOM DU NOUVEAU FICHIER DE PRESETS, PUIS ENTRÉE' : 'NOM DU PRESET, PUIS ENTRÉE (ÉCHAP ANNULE)');
}

// ---------------------------------------------------------------- dessin

var L = {};

function frame(g, x, y, w, h, col, lw, a) {
    g.set_source_rgba(col[0], col[1], col[2], a === undefined ? 1 : a);
    g.set_line_width(lw || 1);
    g.rectangle(x + 0.5, y + 0.5, w - 1, h - 1);
    g.stroke();
}
function fillRect(g, x, y, w, h, col, a) { g.set_source_rgba(col[0], col[1], col[2], a); g.rectangle(x, y, w, h); g.fill(); }

function button(g, x, y, w, h, label, type, on, enabled, extra, a) {
    var th = T(), pitch = Math.min(1.4, (h - 4) / 8);
    a = a === undefined ? 1 : a;
    if (on) fillRect(g, x, y, w, h, th.on, a);
    else frame(g, x, y, w, h, enabled === false ? th.frame : th.mid, 1, a);
    dmText(g, label, x + Math.max(3, (w - dmCols(label) * pitch) / 2), y + (h - 7 * pitch) / 2, pitch,
           on ? th.bg : (enabled === false ? th.frame : th.on), w - 6, a);
    var hit = { x: x, y: y, w: w, h: h, type: type };
    if (extra) for (var k in extra) hit[k] = extra[k];
    UI.hits.push(hit);
    return x + w + 6;
}

// barre de LED segmentée ; f entre 0 et 1
function ledBar(g, x, y, w, h, f, a, col, segpx) {
    var th = T(), n = Math.max(8, Math.floor(w / (segpx || 7))), sw = w / n;
    col = col || th.on;
    f = Math.max(0, Math.min(1, f));
    var lit = Math.round(f * n);
    g.set_source_rgba(col[0], col[1], col[2], th.ghost * 1.4 * a);
    for (var i = lit; i < n; i++) g.rectangle(x + i * sw, y, sw - 2, h);
    g.fill();
    var rb = new Rec();
    for (var j = 0; j < lit; j++) rb.rectangle(x + j * sw, y, sw - 2, h);
    paintLit(g, rb.r, col, a);
}
// repère vertical sur une barre (au-dessus et au-dessous)
function mark(g, x, y, h, col, a, full) {
    g.set_source_rgba(col[0], col[1], col[2], a);
    if (full) g.rectangle(x - 1, y - 3, 2, h + 6);
    else { g.rectangle(x - 1, y - 4, 2, 3); g.rectangle(x - 1, y + h + 1, 2, 3); }
    g.fill();
}
function led(g, x, y, r, on, col, label, a) {
    var th = T();
    col = col || th.on;
    g.set_source_rgba(col[0], col[1], col[2], (on ? 1 : th.ghost * 2) * a);
    g.arc(x + r, y + r, r, 0, Math.PI * 2); g.fill();
    if (on && UI.glow) { g.set_source_rgba(col[0], col[1], col[2], 0.2 * a); g.arc(x + r, y + r, r + 2 + UI.glow, 0, Math.PI * 2); g.fill(); }
    return x + 2 * r + 4 + dmText(g, label, x + 2 * r + 4, y + r - 3.5 * 1.2, 1.2, on ? th.on : th.mid, 0, a) + 10;
}

function paint() {
    var g = mgraphics, sz = g.size, W = sz[0], H = sz[1], th = T();
    UI.hits = [];
    fillRect(g, 0, 0, W, H, th.bg, 1);
    var HEAD = 32, STRIP = 34, FOOT = 22, PAD = 8;
    L = { W: W, H: H };
    drawHeader(g, W, HEAD);
    var colW = (W - 3 * PAD) / 2, bodyH = H - HEAD - STRIP - FOOT - 2 * PAD;
    if (UI.page === 'grilles') drawGrids(g, PAD, HEAD + PAD, W - 2 * PAD, bodyH);
    else for (var i = 0; i < 2; i++) drawVoice(g, VOICES[i], PAD + i * (colW + PAD), HEAD + PAD, colW, bodyH);
    if (UI.bankOpen) drawBank(g, PAD, HEAD + PAD, W - 2 * PAD, bodyH);
    drawStrip(g, 0, H - FOOT - STRIP, W, STRIP);
    drawFooter(g, 0, H - FOOT, W, FOOT);
    if (UI.menu) drawMenu(g);
    if (UI.confirm) drawConfirm(g);
}

function drawHeader(g, W, h) {
    var th = T();
    fillRect(g, 0, 0, W, h, th.frame, 0.35);
    dmText(g, 'SIGNATURE · VIMU SAMPLER', 12, (h - 14) / 2, 2.0, th.on);
    button(g, 316, 6, 60, h - 12, 'JEU', 'tab', UI.page !== 'grilles', true, { page: 'jeu' });
    button(g, 380, 6, 84, h - 12, 'GRILLES', 'tab', UI.page === 'grilles', true, { page: 'grilles' });
    var bx = W - 10 - 74;
    button(g, bx, 6, 74, h - 12, 'D → G', 'copy', false, true, { from: 'droite', to: 'gauche' });
    button(g, bx - 80, 6, 74, h - 12, 'G → D', 'copy', false, true, { from: 'gauche', to: 'droite' });
    dmText(g, 'COPIER', bx - 80 - 52, (h - 9.8) / 2, 1.4, th.mid);
    // banque de la pièce : état, chargement, ouverture de la liste
    var st = bankState(), miss = missingCount(), right = bx - 80 - 64, txt, col = th.mid;
    if (LOAD) { txt = 'CHARGEMENT ' + LOAD.done + '/' + LOAD.total; col = th.alt; }
    else if (st === 'vide') { txt = 'BANQUE VIDE · GLISSER UN DOSSIER'; col = RED; }
    else if (st === 'hors banque') txt = SOUNDS.length + ' SONS (HORS BANQUE)';
    else txt = 'BANQUE ' + BANK.sources.length + ' DOSSIER' + (BANK.sources.length > 1 ? 'S' : '') + ' · ' + SOUNDS.length + ' SONS · ' + st.toUpperCase() + (miss ? ' · ' + miss + ' INTROUV.' : '');
    if (st === 'non chargée' || st === 'partielle' || miss) col = RED;
    var charger = st === 'non chargée' && !LOAD, avail = right - 476 - (charger ? 90 : 0);
    var lw = Math.min(dmCols(txt) * 1.4 + 22, avail), lx = right - lw;
    if (charger) {
        var on = Math.floor(now() / 600) % 2 === 0;
        button(g, right - 84, 6, 84, h - 12, 'CHARGER', 'bk_load', on, true);
        lx -= 90;
    }
    frame(g, lx, 6, lw, h - 12, UI.bankOpen ? th.on : th.frame);
    if (LOAD) fillRect(g, lx + 1, 7, (lw - 2) * LOAD.done / Math.max(1, LOAD.total), h - 14, th.alt, 0.25);
    dmText(g, txt + ' ▸', lx + 8, (h - 9.8) / 2, 1.4, col, lw - 12);
    UI.hits.push({ x: lx, y: 6, w: lw, h: h - 12, type: 'bank' });
    if (st === 'non chargée' || LOAD) dirty = true;          // clignotement, progression
}

// fenêtre de la banque : dossiers de la pièce, lieux de sons de cette machine
function drawBank(g, x, y, w, h) {
    var th = T(), pad = 14, cy = y + pad, rh = 24;
    fillRect(g, x, y, w, h, th.bg, 1);
    frame(g, x, y, w, h, th.on, 1.5);
    UI.hits.push({ x: x, y: y, w: w, h: h, type: 'bk_bg' });
    dmText(g, 'BANQUE DE SONS · PIÈCE ' + PS.file, x + pad, cy, 2.0, th.on);
    button(g, x + w - pad - 80, cy - 3, 80, 20, 'FERMER', 'bk_close', false, true);
    cy += 24;
    dmText(g, 'LES DOSSIERS SONT ENREGISTRÉS AVEC LA PIÈCE ; LES LIEUX DE SONS APPARTIENNENT À CETTE MACHINE.', x + pad, cy, 1.2, th.mid, w - 2 * pad);
    cy += 18;
    // dossiers
    if (!BANK.sources.length) { dmText(g, 'AUCUN DOSSIER : GLISSER UN DOSSIER DE SONS DANS LE PATCH, OU + DOSSIER', x + pad, cy + 6, 1.4, RED, w - 2 * pad); cy += rh; }
    for (var i = 0; i < BANK.sources.length; i++) {
        var s = BANK.sources[i], r = RES[s.id] || {}, ry = cy + i * rh, miss = r.status !== 'ok';
        var col = miss ? RED : (r.n > 0 ? GREEN : th.on), stt = miss ? 'INTROUVABLE' : (r.n > 0 ? r.n + ' SONS' : 'NON CHARGÉ');
        if (UI.reloc === s.id) fillRect(g, x + pad - 4, ry, w - 2 * pad + 8, rh - 2, th.alt, 0.15);
        g.set_source_rgba(col[0], col[1], col[2], 1); g.arc(x + pad + 5, ry + rh / 2 - 1, 4.5, 0, Math.PI * 2); g.fill();
        dmText(g, (i + 1) + ' · ' + s.name + (s.kind === 'file' ? ' (FICHIER)' : ''), x + pad + 16, ry + 5, 1.4, th.on, 230);
        dmText(g, stt, x + pad + 256, ry + 6, 1.2, col, 110);
        dmText(g, r.path || s.path, x + pad + 372, ry + 6, 1.2, th.mid, w - 2 * pad - 372 - 200);
        var bxx = x + w - pad - 190;
        button(g, bxx, ry + 2, 110, rh - 6, UI.reloc === s.id ? 'GLISSER LE DOSSIER…' : 'RELOCALISER', 'bk_reloc', UI.reloc === s.id, true, { id: s.id });
        button(g, bxx + 116, ry + 2, 74, rh - 6, 'RETIRER', 'bk_rm', false, true, { id: s.id });
    }
    cy += Math.max(1, BANK.sources.length) * rh + 8;
    // actions
    var bx = x + pad;
    bx = button(g, bx, cy, 150, 22, LOAD ? 'CHARGEMENT ' + LOAD.done + '/' + LOAD.total : 'CHARGER LA BANQUE', 'bk_load', bankState() === 'non chargée', !LOAD && BANK.sources.length > 0);
    bx = button(g, bx, cy, 96, 22, '+ DOSSIER', 'bk_add', false, true);
    bx += 14;
    dmText(g, 'GLISSER :', bx, cy + 7, 1.3, th.mid); bx += 62;
    bx = button(g, bx, cy, 80, 22, 'AJOUTER', 'bk_drop', DROPMODE === 'ajouter', true, { mode: 'ajouter' }) - 2;
    bx = button(g, bx, cy, 90, 22, 'REMPLACER', 'bk_drop', DROPMODE === 'remplacer', true, { mode: 'remplacer' });
    bx += 14;
    button(g, bx, cy, 130, 22, 'SOUS-DOSSIERS ' + (BANK.sub ? 'ON' : 'OFF'), 'bk_sub', !!BANK.sub, true);
    cy += 40;
    // lieux de sons
    dmText(g, 'LIEUX DE SONS DE CETTE MACHINE (EN SECOURS, DANS CET ORDRE)', x + pad, cy, 1.4, th.on);
    button(g, x + w - pad - 90, cy - 4, 90, 20, '+ LIEU', 'bk_lieu_add', false, true);
    cy += 20;
    if (!LIEUX.length) { dmText(g, 'AUCUN : RELOCALISER UN DOSSIER EN AJOUTE UN', x + pad, cy + 4, 1.2, th.mid); }
    for (var k = 0; k < LIEUX.length; k++) {
        var ly = cy + k * 20;
        dmText(g, (k + 1) + ' · ' + LIEUX[k], x + pad, ly + 4, 1.3, th.on, w - 2 * pad - 90);
        button(g, x + w - pad - 74, ly, 74, 17, 'RETIRER', 'bk_lieu_rm', false, true, { i: k });
    }
    cy = y + h - pad - 14;
    dmText(g, 'SON ABSENT : LA VOIX SE TAIT ET LE SIGNALE EN ROUGE · AUCUN SON NE SE CHARGE TANT QU\'ON NE CLIQUE PAS SUR CHARGER', x + pad, cy, 1.2, th.mid, w - 2 * pad);
}

function drawVoice(g, v, x, y, w, h) {
    var th = T(), act = !!v.v.actif, s = v.s;
    frame(g, x, y, w, h, th.frame);
    // tête : nom, actif, modes
    var TOP = 30, ty = y + 5;
    var nameA = act ? 1 : 0.45;
    var nw = dmText(g, v.name, x + 10, ty + 4, 2.4, th.on, 0, nameA);
    led(g, x + 10 + nw + 12, ty + 6, 5, act, act ? th.on : RED, act ? 'ACTIF' : 'COUPÉ', 1);
    UI.hits.push({ x: x + 10 + nw + 6, y: ty, w: 70, h: 22, type: 'actif', voice: v });
    var bw = Math.min(86, (w - 200) / 3), bx = x + w - 8 - 3 * bw - 8;
    for (var m = 1; m <= 3; m++) bx = button(g, bx, ty, bw, 20, PBY.mode.labels[m - 1], 'mode', v.v.mode === m, true, { voice: v, m: m }) - 2;
    // moniteur
    var MONH = 132, my = y + TOP + 4;
    drawMonitor(g, v, x + 8, my, w - 16, MONH);
    // réglages par groupes
    var top = my + MONH + 6, avail = y + h - 6 - top, hh = 15;
    var rows = PARS.filter(function (p) { return p.group !== 'tete'; });
    var rh = Math.max(15, Math.min(28, (avail - GROUPS.length * hh) / rows.length)), cy = top;
    for (var gi = 0; gi < GROUPS.length; gi++) {
        var G = GROUPS[gi], cur = G.mode === 0 || G.mode === v.v.mode;
        var gw = dmText(g, G.label, x + 10, cy + 3, 1.3, cur ? th.on : th.mid, 0, cur ? 1 : 0.6);
        fillRect(g, x + 18 + gw, cy + 7, w - 30 - gw, 1, cur ? th.mid : th.frame, 0.8);
        cy += hh;
        for (var r = 0; r < rows.length; r++) {
            if (rows[r].group !== G.id) continue;
            drawRow(g, v, rows[r], x + 12, cy, w - 22, rh);
            cy += rh;
        }
    }
}

function drawMonitor(g, v, x, y, w, h) {
    var th = T(), s = v.s, vv = v.v, t = now();
    fillRect(g, x, y, w, h, th.frame, 0.12);
    var stale = t - s.lastData > 1000;
    var GW = Math.min(170, w * 0.36), gx = x + w - GW, lw = w - GW - 12, lx = x + 6;
    var a = vv.actif ? 1 : 0.45;
    // ligne 1 : voyants
    var vy = y + 6, px = lx;
    px = led(g, px, vy, 4, !stale && s.valid, s.valid ? GREEN : RED, stale ? 'PAS DE DONNÉES' : (s.valid ? 'VALIDE' : 'PERDUE'), 1);
    px = led(g, px, vy, 4, !stale && s.closed, th.on, s.closed ? 'FERMÉE' : 'OUVERTE', a);
    px = led(g, px, vy, 4, !stale && s.holding, th.alt, vv.mode === 1 ? 'TIENT' : 'PORTE OK', a);
    if (vv.mode === 1) px = led(g, px, vy, 4, !stale && s.moving, th.alt, 'MOUV.', a);
    if (vv.mode === 3) px = led(g, px, vy, 4, !stale && s.armed, th.alt, 'ARMÉ', a);
    var hz = stale ? '— HZ' : s.hz + ' HZ';
    dmText(g, hz, lx + lw - dmCols(hz) * 1.2, vy + 1, 1.2, th.mid);
    // ligne 2 : rotation brute, avec dead × hyst, dead, dead + rotmax (ou ref)
    var by = y + 24, bh = 12, LAB = 58, bx = lx + LAB, bw = lw - LAB - 46;
    var rmax = Math.max(vv.dead + vv.rotmax, 2 * vv.ref, vv.dead * 3) * 1.15;
    dmText(g, 'ROTATION', lx, by + 2, 1.2, th.mid);
    ledBar(g, bx, by, bw, bh, s.raw / rmax, a, null, 5);
    var u1 = vv.mode === 1;
    mark(g, bx + bw * vv.dead / rmax, by, bh, th.on, 0.9, true);
    if (u1) mark(g, bx + bw * vv.dead * vv.hyst / rmax, by, bh, th.mid, 0.9);
    if (u1 && vv.courbe === 'oct') mark(g, bx + bw * Math.min(1, (vv.dead + vv.rotmax) / rmax), by, bh, th.alt, 0.9, true);
    if ((u1 && vv.courbe === 'lin') || vv.mode === 3) mark(g, bx + bw * Math.min(1, vv.ref / rmax), by, bh, th.alt, 0.9, true);
    segText(g, String(Math.round(s.raw)), bx + bw + 4, by, 40, bh, th.on, 4, a);
    // ligne 3 : enveloppe, avec onset ou seuil (et le réarmement à seuil / 2)
    by += 22;
    dmText(g, 'ENVEL.', lx, by + 2, 1.2, th.mid);
    ledBar(g, bx, by, bw, bh, s.env, a, null, 5);
    if (vv.mode === 2) mark(g, bx + bw * vv.onset, by, bh, th.alt, 0.9, true);
    if (vv.mode === 3) { mark(g, bx + bw * vv.seuil, by, bh, th.alt, 0.9, true); mark(g, bx + bw * vv.seuil * 0.5, by, bh, th.mid, 0.9); }
    segText(g, s.env.toFixed(2), bx + bw + 4, by, 40, bh, th.on, 4, a);
    // ligne 4 : vitesse de lecture (et demi-tons), gain
    by += 22;
    dmText(g, 'VITESSE', lx, by + 3, 1.2, th.mid);
    segNumber(g, s.rate, 2, bx - 6, by, 80, 14, a);
    dmText(g, stStr(Math.abs(s.rate)), bx + 82, by + 3, 1.2, th.alt, 64, a);
    var gx2 = bx + 152, gw2 = bw - 152 + 44;
    if (gw2 > 40) {
        dmText(g, 'GAIN', gx2, by + 3, 1.2, th.mid);
        ledBar(g, gx2 + 32, by + 2, gw2 - 32, 10, s.gain, a, null, 5);
    }
    // ligne 5 : son et dernier événement
    by += 24;
    dmText(g, 'SON', lx, by + 1, 1.2, th.mid);
    if (vv.grille !== 'fixe') { var gt = gridSonText(v); dmText(g, gt.t, bx, by, 1.4, gt.red ? RED : th.alt, lw - LAB - 90); }
    else if (s.nosnd) dmText(g, (s.sndState === 'introuvable' ? 'INTROUVABLE : ' : 'NON CHARGÉ : ') + sndShort(v.snd), bx, by, 1.4, RED, lw - LAB - 90);
    else dmText(g, (vv.sample + 1) + ' · ' + shortName(vv.sample), bx, by, 1.4, th.on, lw - LAB - 90, a);
    var age = t - s.evT;
    if (age < 2000 && s.ev) dmText(g, s.ev, lx + lw - Math.min(86, dmCols(s.ev) * 1.2), by + 1, 1.2, th.alt, 86, 1 - age / 2000 * 0.7);
    // à droite : courbe du mode 1 ou historique de l'enveloppe
    if (vv.mode === 1) drawCurve(g, v, gx, y + 4, GW - 4, h - 8, a);
    else drawHist(g, v, gx, y + 4, GW - 4, h - 8, a);
}

// courbe du mode 1 : vitesse (en demi-tons) selon la rotation, et le point actuel
function drawCurve(g, v, x, y, w, h, a) {
    var th = T(), vv = v.v, s = v.s;
    frame(g, x, y, w, h, th.frame);
    var xmax = (vv.courbe === 'oct' ? vv.dead + vv.rotmax : vv.dead + vv.ref * Math.max(vv.vmin, vv.vmax)) * 1.15;
    var hi = Math.max(12, Math.ceil(semis(Math.max(vv.vmin, vv.vmax)) + 2));
    var lo = vv.vmin > 0 ? Math.min(-12, Math.floor(semis(vv.vmin) - 2)) : -36;
    lo = Math.max(-48, lo);
    var px = x + 4, py = y + 12, pw = w - 8, ph = h - 18;
    var X = function (r) { return px + pw * Math.min(1, r / xmax); };
    var Y = function (st) { return py + ph * (1 - (Math.max(lo, Math.min(hi, st)) - lo) / (hi - lo)); };
    dmText(g, 'COURBE · DT', x + 4, y + 3, 1.0, th.mid);
    // 0 DT, et dead
    fillRect(g, px, Y(0), pw, 1, th.mid, 0.5);
    dmText(g, '0', px + pw - 6, Y(0) - 8, 1.0, th.mid);
    fillRect(g, X(vv.dead), py, 1, ph, th.mid, 0.5);
    // courbe
    g.set_source_rgba(th.on[0], th.on[1], th.on[2], a * UI.bright);
    g.set_line_width(1.5);
    var started = false;
    for (var i = 0; i <= 60; i++) {
        var r = xmax * i / 60, sp = v.speedFor(r);
        if (r <= vv.dead || !(sp > 0)) { started = false; continue; }
        var X1 = X(r), Y1 = Y(semis(sp));
        if (!started) { g.move_to(X1, Y1); started = true; } else g.line_to(X1, Y1);
    }
    g.stroke();
    // point actuel (après l'inertie)
    if (s.holding && s.moving && Math.abs(s.rate) > 0 && now() - s.lastData < 1000) {
        var cx = X(s.raw), cy = Y(semis(Math.abs(s.rate)));
        g.set_source_rgba(th.alt[0], th.alt[1], th.alt[2], 1);
        g.arc(cx, cy, 3.5, 0, Math.PI * 2); g.fill();
    }
    dmText(g, '+' + hi, x + w - 6 - dmCols('+' + hi), py + 2, 1.0, th.frame);
    dmText(g, String(lo), x + w - 6 - dmCols(String(lo)), py + ph - 8, 1.0, th.frame);
}

// historique de l'enveloppe (≈ 5 s) avec onset ou seuil, et les déclenchements
function drawHist(g, v, x, y, w, h, a) {
    var th = T(), vv = v.v, hs = v.s.hist;
    frame(g, x, y, w, h, th.frame);
    dmText(g, 'ENVELOPPE · 5 S', x + 4, y + 3, 1.0, th.mid);
    var px = x + 4, py = y + 12, pw = w - 8, ph = h - 16;
    var Y = function (e) { return py + ph * (1 - Math.max(0, Math.min(1, e))); };
    var lv = vv.mode === 2 ? vv.onset : vv.seuil;
    fillRect(g, px, Y(lv), pw, 1, th.alt, 0.8);
    if (vv.mode === 3) fillRect(g, px, Y(lv * 0.5), pw, 1, th.mid, 0.6);
    var n = hs.length;
    if (n < 2) return;
    var dx = pw / 124;
    for (var j = 0; j < n; j++) if (hs[j][1]) fillRect(g, px + (124 - (n - 1) + j) * dx - 1, py, 2, ph, th.alt, 0.7);
    g.set_source_rgba(th.on[0], th.on[1], th.on[2], a * UI.bright);
    g.set_line_width(1.3);
    for (var i = 0; i < n; i++) {
        var X1 = px + (124 - (n - 1) + i) * dx, Y1 = Y(hs[i][0]);
        if (i === 0) g.move_to(X1, Y1); else g.line_to(X1, Y1);
    }
    g.stroke();
}

function drawLock(g, x, y, locked, a) {
    var th = T(), c = locked ? th.on : th.frame;
    g.set_source_rgba(c[0], c[1], c[2], (locked ? 1 : 0.8) * a);
    g.rectangle(x + 2, y + 5, 10, 8); g.fill();
    g.set_line_width(1.6);
    g.move_to(x + 4, y + 5); g.line_to(x + 4, y + 2); g.line_to(x + 10, y + 2); g.line_to(x + 10, locked ? y + 5 : y + 3);
    g.stroke();
}

function drawRow(g, v, p, x, y, w, h) {
    var th = T(), a = used(p, v) ? 1 : DIM, locked = !!UI.locks[v.name][p.n];
    var LOCKW = 16, VALW = Math.min(92, w * 0.2), LABW = Math.min(150, w * 0.3);
    var cx = x + LABW + 8, cw = w - LABW - VALW - LOCKW - 20, mid = y + h / 2;
    var pitch = Math.min(1.5, (h - 5) / 9), ch = Math.min(h - 5, 16);
    var val = v.v[p.n];
    if (isModified(v, p)) fillRect(g, x - 6, y + 3, 3, h - 6, th.alt, 1);
    var lw = dmText(g, p.label, x, mid - 3.5 * pitch, pitch, th.on, LABW, 0.92 * a);
    if (p.st) dmText(g, stStr(val), x + lw + 8, mid - 3.5 * 1.1, 1.1, th.alt, LABW - lw - 8, a);
    var lx = x + w - LOCKW;
    drawLock(g, lx, mid - 7, locked, a);
    UI.hits.push({ x: lx - 2, y: y, w: LOCKW + 4, h: h, type: 'lock', voice: v, p: p });

    if (p.kind === 'num') {
        ledBar(g, cx, mid - ch / 2, cw, ch, (Number(val) - p.min) / (p.max - p.min), a);
        var fd = (p.def - p.min) / (p.max - p.min);
        fillRect(g, cx + fd * cw - 1, mid - ch / 2 - 3, 2, 2, th.on, 0.55 * a);
        fillRect(g, cx + fd * cw - 1, mid + ch / 2 + 1, 2, 2, th.on, 0.55 * a);
        UI.hits.push({ x: cx, y: y, w: cw, h: h, type: 'bar', voice: v, p: p, x0: cx, w0: cw });
        var vx = x + w - LOCKW - 6 - VALW, vh = Math.min(h - 8, 14), editing = UI.edit && UI.edit.kind === 'value' && UI.edit.voice === v && UI.edit.p === p;
        if (editing) {
            fillRect(g, vx - 3, mid - vh / 2 - 3, VALW + 6, vh + 6, th.on, 0.12);
            segText(g, UI.edit.buf === '' ? '_' : UI.edit.buf, vx, mid - vh / 2, VALW, vh, th.on, 7, 1);
        } else if (!segNumber(g, val, p.dec, vx, mid - vh / 2, VALW, vh, a)) segText(g, fmt(p, val), vx, mid - vh / 2, VALW, vh, th.on, 7, a);
        UI.hits.push({ x: vx - 3, y: y, w: VALW + 6, h: h, type: 'value', voice: v, p: p });
    } else if (p.kind === 'toggle') {
        var on = !!Number(val);
        g.set_source_rgba(th.on[0], th.on[1], th.on[2], (on ? 1 : th.ghost * 1.6) * a);
        g.arc(cx + 7, mid, 6, 0, Math.PI * 2); g.fill();
        dmText(g, on ? 'ON' : 'OFF', cx + 20, mid - 3.5 * pitch, pitch, on ? th.on : th.mid, 0, a);
        UI.hits.push({ x: cx, y: y, w: 70, h: h, type: 'toggle', voice: v, p: p });
    } else if (p.kind === 'seg') {
        var n = p.items.length, sw = Math.min(96, (cw + VALW) / n), sx = cx;
        for (var i = 0; i < n; i++) sx = button(g, sx, mid - ch / 2, sw - 4, ch, p.labels[i], 'seg', val === p.items[i], true, { voice: v, p: p, val: p.items[i] }, a) - 2;
    } else if (p.kind === 'sample') {
        var mw = cw + VALW + 6, c = soundCount();
        var ns = v.s.nosnd && v.v.grille === 'fixe';
        frame(g, cx, mid - ch / 2, mw, ch, ns ? RED : th.mid, 1, a);
        dmText(g, '◂', cx + 4, mid - 3.5 * pitch, pitch, th.mid, 0, a);
        if (ns) dmText(g, (v.s.sndState === 'introuvable' ? 'SON INTROUVABLE : ' : 'SON NON CHARGÉ : ') + sndShort(v.snd), cx + 16, mid - 3.5 * pitch, pitch, RED, mw - 32);
        else dmText(g, (val + 1) + (c ? '/' + c : '') + ' · ' + shortName(val), cx + 16, mid - 3.5 * pitch, pitch, th.on, mw - 32, a);
        dmText(g, '▸', cx + mw - 11, mid - 3.5 * pitch, pitch, th.mid, 0, a);
        UI.hits.push({ x: cx, y: mid - ch / 2, w: 14, h: ch, type: 'sstep', voice: v, p: p, d: -1 });
        UI.hits.push({ x: cx + mw - 14, y: mid - ch / 2, w: 14, h: ch, type: 'sstep', voice: v, p: p, d: 1 });
        UI.hits.push({ x: cx + 14, y: mid - ch / 2, w: mw - 28, h: ch, type: 'sample', voice: v, p: p });
    }
}

function drawStrip(g, x, y, w, h) {
    var th = T(), by = y + 6, bh = h - 12, px = x + 10;
    fillRect(g, x, y, w, h, th.frame, 0.18);
    dmText(g, 'PRESET', px, by + (bh - 9.8) / 2, 1.4, th.mid);
    px += 52;
    var nw = 44, numEdit = UI.edit && UI.edit.kind === 'num';
    frame(g, px, by, nw, bh, numEdit ? th.on : th.frame, numEdit ? 1.5 : 1);
    var ns = numEdit ? UI.edit.buf + '_' : (PS.current !== null && numOf(PS.current) !== null ? numStr(numOf(PS.current)) : 'N°');
    dmText(g, ns, px + 6, by + (bh - 9.8) / 2, 1.4, (numEdit || ns !== 'N°') ? th.on : th.frame, nw - 10);
    UI.hits.push({ x: px, y: by, w: nw, h: bh, type: 'ps_num' });
    px += nw + 6;
    var mw = Math.min(220, w * 0.2), naming = UI.edit && UI.edit.kind === 'name';
    frame(g, px, by, mw, bh, naming ? th.on : th.mid, naming ? 1.5 : 1);
    var shown = naming ? UI.edit.buf + '_' : (PS.current || '—');
    dmText(g, shown, px + 8, by + (bh - 9.8) / 2, 1.4, th.on, mw - 24);
    if (!naming) dmText(g, '▸', px + mw - 12, by + (bh - 9.8) / 2, 1.4, th.mid);
    UI.hits.push({ x: px, y: by, w: mw, h: bh, type: naming ? 'namebox' : 'ps_menu' });
    px += mw + 8;
    px = button(g, px, by, 64, bh, 'SAUVER', 'ps_save', false, true);
    [['gauche', 'GAUCHE'], ['droite', 'DROITE'], ['deux', 'LES DEUX']].forEach(function (sc) {
        px = button(g, px - 4, by, sc[0] === 'deux' ? 70 : 60, bh, sc[1], 'ps_scope', UI.saveScope === sc[0], true, { scope: sc[0] });
    });
    px += 6;
    px = button(g, px, by, 70, bh, 'ANNULER', 'ps_undo', false, !!PS.undo);
    px = button(g, px, by, 80, bh, 'RENOMMER', 'ps_rename', false, !!PS.current);
    px = button(g, px, by, 58, bh, 'SUPPR.', 'ps_delete', PS.confirmDel > now(), !!PS.current);
    button(g, w - 10 - 34, by, 34, bh, '▸', 'ps_next', false, true);
    button(g, w - 10 - 74, by, 34, bh, '◂', 'ps_prev', false, true);
}

function drawFooter(g, x, y, w, h) {
    var th = T();
    fillRect(g, x, y, w, h, th.frame, 0.25);
    var vs = 'VIMU_PANEL ' + VERSION, vw = dmCols(vs) * 1.3, vx = w - 10 - vw;
    dmText(g, vs, vx, y + 6, 1.3, th.frame);
    var fl = 'FICHIER ' + PS.file + ' ▸', fw = Math.min(240, dmCols(fl) * 1.3 + 18), fx = vx - 12 - fw;
    frame(g, fx, y + 3, fw, h - 6, th.frame);
    dmText(g, fl, fx + 9, y + 6, 1.3, th.mid, fw - 18);
    UI.hits.push({ x: fx, y: y + 3, w: fw, h: h - 6, type: 'ps_file' });
    if (UI.footer.text) dmText(g, UI.footer.text, x + 12, y + 6, 1.3, UI.footer.err ? RED : th.mid, fx - 24);
}

function openMenu(kind, items, cur, h, extra) {
    var need = 0;
    for (var i = 0; i < items.length; i++) need = Math.max(need, dmCols(items[i].label) * 1.4 + 24);
    var w = Math.min(Math.max(h.w, 200, need), (L.W || 900) - 8);
    var x = Math.max(4, Math.min(h.x, (L.W || 900) - 4 - w));
    var hi = 0;
    for (var k = 0; k < items.length; k++) if (items[k].value === cur) hi = k;
    UI.menu = { kind: kind, items: items, cur: cur, x: x, y: h.y, w: w, h: h.h, extra: extra || {}, top: -1, hi: hi, filter: '', follow: true };
}

// éléments visibles : filtrés par le texte tapé (sans tenir compte des majuscules)
function menuView(m) {
    if (!m.filter) return m.items;
    var f = normText(m.filter);
    return m.items.filter(function (it) { return normText(it.label).indexOf(f) >= 0; });
}
var MENU_IH = 18;
function menuRows(m) { return Math.max(3, Math.floor((L.H - 12) / MENU_IH) - 2); }   // place pour ▲ et ▼
function menuScroll(d) {
    var m = UI.menu;
    if (!m) return;
    var view = menuView(m), n = Math.min(view.length, menuRows(m));
    m.top = Math.max(0, Math.min(view.length - n, (m.top < 0 ? 0 : m.top) + d));
    m.follow = false;                                         // défilement libre : on ne revient pas au son surligné
    dirty = true;
}
function menuEnsure(m, view, n) {
    if (m.hi >= view.length) m.hi = Math.max(0, view.length - 1);
    if (m.top < 0) m.top = Math.max(0, m.hi - Math.floor(n / 2));
    if (m.follow) {                                             // après ↑ ↓ ou une recherche : le son surligné reste visible
        if (m.hi < m.top) m.top = m.hi;
        if (m.hi >= m.top + n) m.top = m.hi - n + 1;
    }
    m.top = Math.max(0, Math.min(Math.max(0, view.length - n), m.top));
}

function drawMenu(g) {
    var th = T(), m = UI.menu, ih = MENU_IH, view = menuView(m);
    var rows = menuRows(m), n = Math.min(view.length, rows), longList = m.items.length > rows;
    menuEnsure(m, view, n);
    var extra = (longList || m.filter ? 1 : 0) + (view.length > n ? 2 : 0);   // ligne de recherche, ▲ ▼
    var hgt = (Math.max(n, 1) + extra) * ih + 6, y = m.y + m.h + 2;
    if (y + hgt > L.H - 4) y = Math.max(4, m.y - hgt - 2);
    UI.hits.push({ x: m.x, y: y, w: m.w, h: hgt, type: 'menubg' });
    fillRect(g, m.x, y, m.w, hgt, th.bg, 1);
    frame(g, m.x, y, m.w, hgt, th.on, 1.5);
    var iy = y + 3;
    if (longList || m.filter) {
        var ft = m.filter ? 'CHERCHER : ' + m.filter + '_  (' + view.length + ')' : 'TAPER POUR CHERCHER · ↑ ↓ · ENTRÉE · MOLETTE';
        dmText(g, ft, m.x + 10, iy + 5, 1.2, m.filter ? th.alt : th.mid, m.w - 20);
        iy += ih;
    }
    if (view.length > n) {
        var canUp = m.top > 0;
        dmText(g, '▲', m.x + m.w / 2 - 3, iy + 5, 1.2, canUp ? th.on : th.frame);
        UI.hits.push({ x: m.x, y: iy, w: m.w, h: ih, type: 'menuup' });
        iy += ih;
    }
    if (!view.length) dmText(g, 'AUCUN SON NE CORRESPOND', m.x + 10, iy + 5, 1.4, RED, m.w - 20);
    for (var i = 0; i < n; i++) {
        var it = view[m.top + i], cur = it.value === m.cur, hl = (m.top + i) === m.hi;
        if (cur) fillRect(g, m.x + 2, iy, m.w - 4, ih, th.on, 1);
        else if (hl) fillRect(g, m.x + 2, iy, m.w - 4, ih, th.on, 0.22);
        dmText(g, it.label, m.x + 10, iy + 5, 1.4, cur ? th.bg : (it.dim ? th.mid : th.on), m.w - 20);
        UI.hits.push({ x: m.x, y: iy, w: m.w, h: ih, type: 'menuitem', it: it });
        iy += ih;
    }
    if (view.length > n) {
        var canDown = m.top + n < view.length;
        dmText(g, '▼', m.x + m.w / 2 - 3, iy + 5, 1.2, canDown ? th.on : th.frame);
        UI.hits.push({ x: m.x, y: iy, w: m.w, h: ih, type: 'menudown' });
        // ascenseur
        var trackY = y + 3 + ((longList || m.filter) ? ih : 0) + ih, trackH = n * ih;
        fillRect(g, m.x + m.w - 6, trackY + trackH * m.top / view.length, 3, Math.max(6, trackH * n / view.length), th.mid, 0.9);
    }
}

// molette ou pavé tactile : fait défiler le menu ouvert
function onwheel(x, y, dx, dy, cmd, shift, capslock, option, ctrl) {
    if (!UI.menu) return;
    var d = Number(dy) || 0;
    if (!d) return;
    menuScroll(d > 0 ? -3 : 3);
}

// clavier dans un menu ouvert : filtre, ↑ ↓, Entrée, Échap
function menuKey(code) {
    var m = UI.menu, view = menuView(m);
    if (code === 27) { if (m.filter) { m.filter = ''; m.hi = 0; m.top = -1; } else UI.menu = null; }
    else if (code === 30) { m.hi = Math.max(0, m.hi - 1); m.follow = true; }
    else if (code === 31) { m.hi = Math.min(view.length - 1, m.hi + 1); m.follow = true; }
    else if (code === 13 || code === 3) { var it = view[m.hi]; UI.menu = null; if (it) menuPick(m, it); }
    else if (code === 8 || code === 127) { m.filter = m.filter.slice(0, -1); m.hi = 0; m.top = -1; m.follow = true; }
    else if (code >= 32 && code < 127) { m.filter += String.fromCharCode(code); m.hi = 0; m.top = -1; m.follow = true; }
    dirty = true;
}

// ---------------------------------------------------------------- page GRILLES

// page GRILLES : réglages de la grille A ou B à gauche, la grille et les mains en direct à droite
function drawGrids(g, x, y, w, h) {
    var th = T(), k = UI.gridSel || 'a', gr = GRIDS[k], pad = 12, LW = 330, cy = y + pad;
    frame(g, x, y, w, h, th.frame);
    // choix de la grille
    dmText(g, 'GRILLE', x + pad, cy + 5, 2.0, th.on);
    button(g, x + pad + 90, cy, 50, 22, 'A', 'gsel', k === 'a', true, { k: 'a' });
    button(g, x + pad + 146, cy, 50, 22, 'B', 'gsel', k === 'b', true, { k: 'b' });
    cy += 30;
    var users = VOICES.filter(function (v) { return v.v.grille === k; }).map(function (v) { return v.name.toUpperCase(); });
    dmText(g, users.length ? 'JOUÉE PAR : ' + users.join(' · ') : 'AUCUNE MAIN NE JOUE CETTE GRILLE (RÉGLAGE SOURCE, PAGE JEU)', x + pad, cy, 1.2, users.length ? th.alt : th.mid, LW - pad);
    cy += 20;
    // colonnes et lignes
    [['COLONNES', 'gcols', gr.cols], ['LIGNES', 'grows', gr.rows]].forEach(function (row) {
        dmText(g, row[0], x + pad, cy + 6, 1.4, th.on);
        for (var n = 1; n <= GRID_MAX; n++) button(g, x + pad + 96 + (n - 1) * 36, cy, 32, 20, String(n), row[1], row[2] === n, true, { n: n });
        cy += 28;
    });
    cy += 6;
    // zone, en largeurs d'épaules, autour du milieu des épaules
    dmText(g, 'ZONE (EN LARGEURS D\'ÉPAULES)', x + pad, cy, 1.3, th.mid);
    cy += 18;
    [['GAUCHE', 0], ['DROITE', 1], ['BAS', 2], ['HAUT', 3]].forEach(function (row) {
        var bx = x + pad + 70, bw = LW - pad - 70 - 60, f = (gr.zone[row[1]] + 3) / 6;
        dmText(g, row[0], x + pad, cy + 4, 1.3, th.on);
        ledBar(g, bx, cy + 1, bw, 12, f, 1, null, 5);
        fillRect(g, bx + bw / 2 - 1, cy - 2, 2, 18, th.mid, 0.7);                    // repère du milieu des épaules
        dmText(g, (gr.zone[row[1]] >= 0 ? '+' : '') + gr.zone[row[1]].toFixed(2), bx + bw + 8, cy + 3, 1.3, th.on);
        UI.hits.push({ x: bx, y: cy - 3, w: bw, h: 20, type: 'gbar', k: k, i: row[1], x0: bx, w0: bw });
        cy += 22;
    });
    cy += 6;
    // calibrage
    var cal = UI.calib && UI.calib.grid === k;
    button(g, x + pad, cy, 140, 26, cal ? 'CALIBRAGE…' : 'CALIBRER', 'gcalib', cal, true);
    if (cal) {
        var left = Math.max(0, Math.ceil((UI.calib.dur - (now() - UI.calib.t0)) / 1000));
        dmText(g, String(left), x + pad + 160, cy - 2, 4.0, th.alt);
    }
    cy += 34;
    dmText(g, 'UNE MAIN À UN COIN, L\'AUTRE AU COIN OPPOSÉ ;', x + pad, cy, 1.2, th.mid, LW - pad); cy += 13;
    dmText(g, 'LA ZONE SE RÈGLE APRÈS 3 SECONDES.', x + pad, cy, 1.2, th.mid, LW - pad); cy += 22;
    // copie, vider
    var other = k === 'a' ? 'b' : 'a';
    button(g, x + pad, cy, 150, 22, 'COPIER VERS ' + other.toUpperCase(), 'gcopy', false, true, { k: k, to: other });
    button(g, x + pad + 160, cy, 110, 22, 'VIDER', 'gclear', UI.confirmClear === k && UI.confirmClearT > now(), true, { k: k });
    cy += 34;
    // position des mains
    ['l', 'r'].forEach(function (sd) {
        var P = POS[sd], ok = posOk(sd), lab = sd === 'l' ? 'MAIN GAUCHE' : 'MAIN DROITE';
        dmText(g, lab + (ok ? '  ' + (P.u >= 0 ? '+' : '') + P.u.toFixed(2) + '  ' + (P.y >= 0 ? '+' : '') + P.y.toFixed(2) : '  POSITION INCONNUE'), x + pad, cy, 1.3, ok ? th.on : RED, LW - pad);
        cy += 16;
    });
    if (!posOk('l') && !posOk('r')) dmText(g, 'ENVOYER /body3d/feat SUR [r vimu_body3d]', x + pad, cy + 2, 1.2, th.mid, LW - pad);

    // la grille, vue comme la personne la voit
    var ax = x + LW + 20, ay = y + pad + 16, aw = w - LW - 20 - pad, ah = h - 2 * pad - 30;
    var z = gr.zone, cw = aw / gr.cols, chh = ah / gr.rows;
    dmText(g, 'GRILLE ' + k.toUpperCase() + ' · ' + gr.cols + ' × ' + gr.rows + ' · VUE PAR LA PERSONNE (COLONNE 1 À SA GAUCHE)', ax, y + pad, 1.3, th.mid, aw);
    var here = {};
    VOICES.forEach(function (v) {
        if (v.v.grille !== k || !posOk(v.side)) return;
        var c = cellAt(gr, POS[v.side].u, POS[v.side].y, null);
        if (c) here[c.c + ',' + c.r] = (here[c.c + ',' + c.r] || '') + (v.side === 'l' ? 'G' : 'D');
    });
    for (var r = 0; r < gr.rows; r++) for (var c = 0; c < gr.cols; c++) {
        var key = c + ',' + r, cx = ax + c * cw, cyy = ay + r * chh, id = gr.cells[key], idx = id ? findSound(id) : -1;
        if (here[key]) fillRect(g, cx + 1, cyy + 1, cw - 2, chh - 2, th.on, 0.16);
        frame(g, cx, cyy, cw, chh, here[key] ? th.alt : th.frame, here[key] ? 2 : 1);
        dmText(g, (c + 1) + ',' + (r + 1), cx + 5, cyy + 5, 1.1, th.mid);
        if (!id) dmText(g, 'VIDE', cx + 8, cyy + chh / 2 - 4, 1.4, th.frame, cw - 16);
        else {
            var nm = sndShort(id);
            dmText(g, nm, cx + 8, cyy + chh / 2 - 6, Math.min(1.6, (cw - 16) / Math.max(4, dmCols(nm))), idx >= 0 ? th.on : RED, cw - 16);
            if (idx < 0) dmText(g, SOUNDS.length ? 'INTROUVABLE' : 'NON CHARGÉ', cx + 8, cyy + chh / 2 + 8, 1.1, RED, cw - 16);
        }
        VOICES.forEach(function (v) {                                  // dernière case jouée par chaque main
            if (v.s.cellGrid === k && v.s.cell && v.s.cell.c === c && v.s.cell.r === r) {
                var mx = v.side === 'l' ? cx + cw - 22 : cx + cw - 11;
                dmText(g, v.side === 'l' ? 'G' : 'D', mx, cyy + 5, 1.1, th.alt);
            }
        });
        UI.hits.push({ x: cx, y: cyy, w: cw, h: chh, type: 'gcell', k: k, c: c, r: r });
    }
    // les mains (un peu au-delà de la zone, elles restent visibles au bord)
    ['l', 'r'].forEach(function (sd) {
        if (!posOk(sd)) return;
        var P = POS[sd], fx = (P.u - z[0]) / (z[1] - z[0]), fy = (z[3] - P.y) / (z[3] - z[2]);
        var out = fx < 0 || fx > 1 || fy < 0 || fy > 1;
        var px = ax + Math.max(-0.04, Math.min(1.04, fx)) * aw, py = ay + Math.max(-0.04, Math.min(1.04, fy)) * ah;
        var uses = VOICES.some(function (v) { return v.side === sd && v.v.grille === k; });
        var col = sd === 'l' ? GREEN : th.alt;
        g.set_source_rgba(col[0], col[1], col[2], uses ? 1 : 0.35);
        g.arc(px, py, out ? 5 : 8, 0, Math.PI * 2); g.fill();
        dmText(g, sd === 'l' ? 'G' : 'D', px - 3, py - 3.5, 1.0, th.bg);
    });
}

// ligne SON de la page JEU quand la voix joue une grille
function gridSonText(v) {
    var s = v.s, k = v.v.grille, base = 'GRILLE ' + k.toUpperCase();
    if (s.cellGrid === k && s.cellState && s.cellState !== 'ok') return { t: base + ' · ' + s.cellState + (s.cell ? ' (CASE ' + cellName(s.cell) + ')' : ''), red: true };
    if (s.cellGrid === k && s.cell) return { t: base + ' · CASE ' + cellName(s.cell) + ' · ' + shortName(v.v.sample), red: false };
    return { t: base + ' · LA CASE CHOISIT LE SON AU DÉBUT DU GESTE', red: false };
}

function gridClick(h) {
    var t = h.type;
    if (t === 'gsel') { UI.gridSel = h.k; saveStateSoon(); }
    else if (t === 'gcols') setGridSize(UI.gridSel || 'a', h.n, null);
    else if (t === 'grows') setGridSize(UI.gridSel || 'a', null, h.n);
    else if (t === 'gcalib') calibrate(UI.gridSel || 'a');
    else if (t === 'gcopy') gridCmd(h.k, 'copier', [h.to]);
    else if (t === 'gclear') {
        if (UI.confirmClear === h.k && UI.confirmClearT > now()) { UI.confirmClear = null; gridCmd(h.k, 'vider', []); footer('GRILLE ' + h.k.toUpperCase() + ' VIDÉE'); }
        else { UI.confirmClear = h.k; UI.confirmClearT = now() + 2500; footer('CLIQUER ENCORE SUR VIDER POUR EFFACER LES SONS DE LA GRILLE ' + h.k.toUpperCase(), true); }
    }
    else if (t === 'gcell') {
        var c2 = soundCount();
        if (!c2) { footer('AUCUN SON CHARGÉ : CHARGER LA BANQUE', true); return; }
        var id = GRIDS[h.k].cells[h.c + ',' + h.r], cur = id ? findSound(id) : '__none';
        var items = [{ label: '— AUCUN SON (CASE MUETTE) —', value: '__none', dim: true }];
        for (var i = 0; i < c2; i++) items.push({ label: (i + 1) + ' · ' + soundName(i), value: i });
        openMenu('cell', items, cur, h, { k: h.k, c: h.c, r: h.r });
    }
    else if (t === 'gbar') {
        if (UI.optionKey) { setZone(h.k, h.i, newGrid().zone[h.i]); return; }
        UI.gdrag = { k: h.k, i: h.i, h: h };
        setZone(h.k, h.i, Math.round((-3 + 6 * Math.max(0, Math.min(1, (UI.mx - h.x0) / h.w0))) * 100) / 100);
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
function quant(p, v) { var q = Math.pow(10, p.dec + 1); return Math.round(v * q) / q; }
function barValue(h, x) { var p = h.p, f = Math.max(0, Math.min(1, (x - h.x0) / h.w0)); return quant(p, p.min + f * (p.max - p.min)); }

function stripClick(h) {
    var t = h.type;
    if (t === 'ps_save') {
        if (PS.current) savePreset(PS.current, UI.saveScope);
        else startNameEdit('save', '');
    }
    else if (t === 'ps_scope') { UI.saveScope = h.scope; saveStateSoon(); }
    else if (t === 'ps_undo') undoRecall();
    else if (t === 'ps_rename') { if (PS.current) startNameEdit('rename', PS.current); }
    else if (t === 'ps_delete') {
        if (!PS.current) return;
        if (PS.confirmDel > now()) { PS.confirmDel = 0; deletePreset(PS.current); }
        else { PS.confirmDel = now() + 2500; footer('CLIQUER ENCORE SUR SUPPR. POUR EFFACER « ' + PS.current + ' »', true); }
    }
    else if (t === 'ps_next') guard('PASSER AU PRESET SUIVANT', function () { stepPreset(1); });
    else if (t === 'ps_prev') guard('PASSER AU PRESET PRÉCÉDENT', function () { stepPreset(-1); });
    else if (t === 'ps_menu') {
        var items = sortedNames().map(function (n) { return { label: labelOf(n) + ' (' + scopeOf(PS.data.presets[n]) + ')', value: n }; });
        items.push({ label: '+ NOUVEAU PRESET…', value: '__new', dim: true });
        openMenu('preset', items, PS.current, h);
    }
    else if (t === 'ps_file') {
        var fi = presetFiles().map(function (f) { return { label: f, value: f }; });
        fi.push({ label: '+ NOUVEAU FICHIER…', value: '__new', dim: true });
        openMenu('file', fi, PS.file, h);
    }
    else if (t === 'ps_num') { if (!PS.current) footer('RAPPELER OU SAUVER UN PRESET, PUIS DOUBLE-CLIC POUR LUI DONNER UN NUMÉRO'); }
}

function bankClick(h) {
    var t = h.type;
    if (t === 'bk_close') { UI.bankOpen = false; UI.reloc = null; }
    else if (t === 'bk_load') { if (!LOAD && BANK.sources.length) bankLoad(true); }
    else if (t === 'bk_add') askFolder('add');
    else if (t === 'bk_drop') { DROPMODE = h.mode; saveStateSoon(); }
    else if (t === 'bk_sub') { BANK.sub = BANK.sub ? 0 : 1; saveBank(); footer('SOUS-DOSSIERS ' + (BANK.sub ? 'INCLUS' : 'IGNORÉS') + ' AU PROCHAIN CHARGEMENT'); }
    else if (t === 'bk_rm') {
        if (UI.confirmRm === h.id && UI.confirmRmT > now()) { UI.confirmRm = null; removeSource(h.id); }
        else { UI.confirmRm = h.id; UI.confirmRmT = now() + 2500; footer('CLIQUER ENCORE SUR RETIRER POUR ENLEVER « ' + srcName(h.id) + ' » DE LA BANQUE', true); }
    }
    else if (t === 'bk_reloc') {
        if (UI.reloc === h.id) { UI.reloc = null; askFolder('reloc', h.id); }
        else { UI.reloc = h.id; footer('GLISSER LE BON DOSSIER DANS LE PATCH (OU RECLIQUER POUR LE CHOISIR DANS UNE FENÊTRE)'); }
    }
    else if (t === 'bk_lieu_add') askFolder('lieu');
    else if (t === 'bk_lieu_rm') removeLieu(h.i);
}

// choix d'un élément d'un menu (clic ou Entrée)
function menuPick(m, it) {
    if (m.kind === 'sample') setVal(m.extra.voice, PBY.sample, it.value, 'ui');
    else if (m.kind === 'cell') setCell(m.extra.k, m.extra.c, m.extra.r, it.value === '__none' ? null : it.value);
    else if (m.kind === 'preset') {
        if (it.value === '__new') startNameEdit('save', '');
        else if (it.value !== PS.current) guard('RAPPELER « ' + it.value + ' »', function () { recallPreset(it.value); });
        else recallPreset(it.value);
    }
    else if (m.kind === 'file') {
        if (it.value === '__new') guard('CRÉER UNE NOUVELLE PIÈCE', function () { startNameEdit('file', ''); });
        else if (it.value !== PS.file) guard('PASSER À LA PIÈCE « ' + it.value + ' »', function () { loadPresetFile(it.value, false); });
    }
    dirty = true;
}

function onclick(x, y, but, cmd, shift, capslock, option, ctrl) {
    var h = hitAt(x, y);
    if (UI.confirm) { if (h && h.type.indexOf('cf_') === 0 && h.type !== 'cf_bg') confirmClick(h.type); return; }
    if (UI.menu) {
        var m = UI.menu;
        UI.menu = null;
        if (h && (h.type === 'menuup' || h.type === 'menudown' || h.type === 'menubg')) {    // défilement : le menu reste ouvert
            UI.menu = m;
            if (h.type !== 'menubg') menuScroll((h.type === 'menuup' ? -1 : 1) * Math.max(1, menuRows(m) - 2));
            dirty = true; return;
        }
        if (h && h.type === 'menuitem') menuPick(m, h.it);
        dirty = true; return;
    }
    if (UI.edit && UI.edit.kind === 'name' && !(h && h.type === 'namebox')) UI.edit = null;
    if (UI.edit && UI.edit.kind === 'num' && !(h && h.type === 'ps_num')) UI.edit = null;
    if (UI.edit && UI.edit.kind === 'value' && !(h && h.type === 'value' && h.p === UI.edit.p && h.voice === UI.edit.voice)) UI.edit = null;
    dirty = true;
    if (!h) return;
    if (UI.bankOpen && h.type !== 'bank' && h.type.indexOf('bk_') !== 0 && h.type.indexOf('ps_') !== 0 && h.type !== 'copy') return;
    if (h.type.indexOf('ps_') === 0) { stripClick(h); return; }
    if (h.type === 'bank') { UI.bankOpen = !UI.bankOpen; UI.reloc = null; return; }
    if (h.type.indexOf('bk_') === 0) { bankClick(h); return; }
    if (h.type === 'tab') { UI.page = h.page; saveStateSoon(); return; }
    if (h.type.charAt(0) === 'g' && ['gsel', 'gcols', 'grows', 'gcalib', 'gcopy', 'gclear', 'gcell', 'gbar'].indexOf(h.type) >= 0) {
        UI.mx = x; UI.optionKey = !!option; gridClick(h); return;
    }
    var v = h.voice, p = h.p;
    if (h.type === 'copy') { copyVoice(h.from, h.to); return; }
    if (h.type === 'mode') { setVal(v, PBY.mode, h.m, 'ui'); return; }
    if (h.type === 'actif') { setVal(v, PBY.actif, v.v.actif ? 0 : 1, 'ui'); return; }
    if (h.type === 'lock') {
        UI.locks[v.name][p.n] = !UI.locks[v.name][p.n]; saveStateSoon();
        footer(v.name + '/' + p.n + (UI.locks[v.name][p.n] ? ' VERROUILLÉ' : ' DÉVERROUILLÉ'));
        return;
    }
    if (option && p) { setVal(v, p, p.def, 'ui'); return; }
    if (h.type === 'bar') {
        if (UI.locks[v.name][p.n]) { setVal(v, p, v.v[p.n], 'ui'); return; }
        delete UI.ramps['/' + v.name + '/' + p.n];
        UI.drag = { voice: v, p: p, h: h, x0: x, v0: Number(v.v[p.n]), fine: !!shift };
        if (!shift) setVal(v, p, barValue(h, x), 'ui');
    }
    else if (h.type === 'toggle') setVal(v, p, v.v[p.n] ? 0 : 1, 'ui');
    else if (h.type === 'seg') setVal(v, p, h.val, 'ui');
    else if (h.type === 'sstep') {
        var c = soundCount();
        if (c) setVal(v, p, (v.v.sample + h.d + c) % c, 'ui');
    }
    else if (h.type === 'sample') {
        var c2 = soundCount();
        if (!c2) { footer('GLISSER UN DOSSIER DE SONS DANS LE PATCH', true); return; }
        var items = [];
        for (var i = 0; i < c2; i++) items.push({ label: (i + 1) + ' · ' + soundName(i), value: i });
        openMenu('sample', items, v.v.sample, h, { voice: v });
    }
}

function ondrag(x, y, but, cmd, shift, capslock, option, ctrl) {
    if (UI.gdrag) {
        if (!but) { UI.gdrag = null; return; }
        var gd = UI.gdrag;
        setZone(gd.k, gd.i, Math.round((-3 + 6 * Math.max(0, Math.min(1, (x - gd.h.x0) / gd.h.w0))) * 100) / 100);
        return;
    }
    var d = UI.drag;
    if (!d) return;
    if (!but) { UI.drag = null; return; }
    var v;
    if (shift || d.fine) {
        if (!d.fine) { d.fine = true; d.x0 = x; d.v0 = Number(d.voice.v[d.p.n]); }
        v = d.v0 + (x - d.x0) / d.h.w0 * (d.p.max - d.p.min) * 0.1;
    } else v = barValue(d.h, x);
    setVal(d.voice, d.p, quant(d.p, Math.max(d.p.min, Math.min(d.p.max, v))), 'ui');
}

function ondblclick(x, y, but, cmd, shift, capslock, option, ctrl) {
    var h = hitAt(x, y);
    UI.drag = null;
    if (h && h.type === 'ps_num') {
        if (!PS.current) return;
        var cn = numOf(PS.current);
        UI.edit = { kind: 'num', name: PS.current, buf: cn !== null ? numStr(cn) : '' };
        footer('NUMÉRO DE « ' + PS.current + ' » : CHIFFRES, ENTRÉE (VIDE = SANS NUMÉRO)');
    } else if (h && h.type === 'value') {
        if (UI.locks[h.voice.name][h.p.n]) { footer(h.voice.name + '/' + h.p.n + ' EST VERROUILLÉ (CLIQUER SUR LE CADENAS)', true); return; }
        UI.edit = { kind: 'value', voice: h.voice, p: h.p, buf: '' };
        footer('SAISIE : ENTRÉE VALIDE, ÉCHAP ANNULE');
    }
    dirty = true;
}

function onresize(w, h) { dirty = true; }

// les fonctions internes ne sont pas des messages Max
[used, soundCount, soundName, Voice, voiceOf, now, T, normText, dmCols, dmText, segPath, Rec, paintLit, segNumber,
 segText, fmt, semis, stStr, norm, setVal, valOf, footer, info, err, setBoth, control, parCmd, stepRamps, copyVoice,
 folder, fileExists, readJSON, writeJSON, cleanName, presetPath, voiceVals, saveState, saveStateSoon, applyVals,
 loadState, initVoices, loadPresetFile, presetFiles, writePresets, isNumStr, numStr, numOf, numbered, presetByNum,
 sortedNames, scopeOf, labelOf, presetVal, isModified, savePreset, recallPreset, undoRecall, deletePreset,
 renamePreset, setNumber, stepPreset, presetCmd, startNameEdit, frame, fillRect, button, ledBar, mark, led, drawHeader,
 drawVoice, drawMonitor, drawCurve, drawHist, drawLock, drawRow, drawStrip, drawFooter, openMenu, drawMenu, hitAt,
 quant, barValue, stripClick, srcById, srcName, pstrip, pkey, joinp, baseName, parentPath, listDir, natCmp, scanSource,
 resolveSource, resolveSources, pb, pbCount, pbRows, scanPoly, attachSources, bankState, missingCount, bankLoad, bankReport,
 saveBank, newId, addSource, removeSource, relocate, addLieu, removeLieu, askFolder, chosen, dropped, bankCmd, lieuxCmd,
 newGrid, gridKey, bodyData, posOk, cellAt, cellName, cellId, gridChanged, setGridSize, setZone, setCell,
 gridsVals, applyGrids, gridSig, calibrate, calibStep, gridCmd, drawGrids, gridSonText, gridClick, menuView, menuRows, menuScroll, menuEnsure, menuKey, menuPick, sameSnd, unsavedInfo, guard, confirmClick, drawConfirm, legacySnd, shortName, sndShort, identOf, findSound, resolveVoice, resolveAll, setNoSnd, drawBank, bankClick, recSave, recLoad].forEach(function (f) { f.local = 1; });
