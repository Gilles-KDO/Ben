// Ben's Christmas Golf Tour — boucle de jeu
(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);

  // ---------- Répliques ----------
  const LINES = {
    neg: ["La piquette Jack, t'es mauvaiiis !", "On est en 2026 Herr Benjamin, on peut avoir une seconde chance !"],
    pos: ["La vache, et j'ai pas forcé hein ! Je suis allé pépère !! Ca c'est mes clubs. Ils ont fait 2ième à Crans-Montana ces clubs là !!"],
    // encouragements (départ, avant un coup) : toujours positifs
    wife: [
      "Allez mon champion, tu vas l'avoir !",
      "Respire, détends les épaules… et tape !",
      "Tiger Woods n'a qu'à bien se tenir !",
      "Adeline croit en toi, mon Ben !",
      "Allez Ben, montre-leur qui c'est le patron !",
      "Tu as le swing du jour, je le sens !",
      "Vas-y mon chéri, celui-là est pour moi !",
    ],
    // consolations : seulement après un mauvais coup
    wifeConsole: [
      "Pas grave ! Le prochain sera le bon !",
      "Tu sais ce qui va pas, mon chéri ? C'est le planté du bâton.", // Les Bronzés font du ski
      "Je t'aime même quand tu slices, mon chéri !",
    ],
    // clins d'œil à des films cultes (validés par Gilles)
    benHole2: "J'y vais, mais j'ai peur !",                 // Les Bronzés font du ski (départ face au plan d'eau)
    benHole3: "J'aime me battre.",                          // OSS 117 (départ du par 5)
    benBunker: "J'arrive pas à jouer ! Le sable il est trop mou !", // Les Bronzés font du ski
    wifeBunker2: "Je ne te jette pas la pierre, Ben, mais j'étais à deux doigts de m'agacer.", // Le Père Noël est une ordure
    wifePast: "Ça dépend, ça dépasse !",                    // Le Père Noël est une ordure (balle au-delà du green)
    wifeDouble: "Tu fais peine à voir, on dirait un cheval qu'a raté une haie…", // Le Dîner de cons
    carBen2: "Bon, dans une demi-heure je nous considère comme définitivement perdus.", // Les Bronzés font du ski
    // la 1re fois, cette réplique est remplacée par la vidéo assets/stratege.mp4 ; ensuite elle revient dans la bulle d'Adeline
    wifeStrat: "Ce n'est pas la stratégie qui m'inquiète, c'est le stratège !",
    wifeBunker: "C'est juste une grande plage, mon chéri ! Tape sous la balle !",
    wifeWater: "Bon… au moins la balle a pris un bain !",
    wifeGreen: "Sur le green ! Doucement maintenant…",
    wifeClap: ["Bravo mon chéri ! Je suis fière de toi !", "Mon champion ! Tu vois quand tu veux !", "Ça, c'est mon Ben !"],
    wifeSquirrel: "Même les écureuils veulent jouer avec toi, mon chéri !",
    mulligan: "Ça compte pas, j'étais pas prêt ! On est en 2026, on peut avoir une seconde chance !",
    elders: "C'est possible de jouer tranquille ?!",
    carBen: "Elle a 300 000 bornes, elle m'a jamais lâché… sauf aujourd'hui !",
    carWife: "Je t'avais dit de la changer !",
    mealWife: "Un petit break entre 2 parcours avec un plateau de fruits de mer, mon chéri ?",
    mealBen: "Un petit voyage à l'île Maurice, ça te dirait ?",
    carCard: ["Heureusement, Gillou passait par là…", "Ben arrive quand même au départ !"],
  };
  let clapI = 0;
  let negI = 0, posI = 0, wifeI = Math.floor(Math.random() * LINES.wife.length);
  const nextNeg = () => LINES.neg[negI++ % LINES.neg.length];
  const nextPos = () => LINES.pos[posI++ % LINES.pos.length];
  const nextWife = () => LINES.wife[wifeI++ % LINES.wife.length];
  let consoleI = 0;
  const nextConsole = () => LINES.wifeConsole[consoleI++ % LINES.wifeConsole.length];
  // mauvais coup (bunker / hors-limites) : la 1re fois de la partie, vidéo du stratège ;
  // ensuite Adeline dit la phrase dans sa bulle (en alternance avec sa réplique bunker)
  let stratPlayed = false, failPlayed = false, bunkerI = 0;
  function badShotWife(kind) {
    if (!stratPlayed) { stratPlayed = true; playStratVideo(); return; }
    if (kind === 'bunker' && bunkerI++ % 2 === 0) say('wife', LINES.wifeBunker);
    else say('wife', LINES.wifeStrat);
  }
  function playStratVideo() {
    const wrap = $('strat-wrap'), v = $('strat-video');
    // la vidéo couvre tout l'écran (et bloque les touches) ; le jeu continue derrière
    wrap.classList.remove('hidden');
    Sound.duck(true);
    v.currentTime = 0; v.muted = false;
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      v.pause(); wrap.classList.add('hidden'); Sound.duck(false);
      v.onended = v.onerror = null;
    };
    v.onended = finish; v.onerror = finish;
    const p = v.play();
    if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(finish); });
    later(20, finish);
  }

  // ---------- Écran / repère logique ----------
  const H = 450; let W = 800, SCALE = 1, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    const cw = window.innerWidth, ch = window.innerHeight;
    canvas.width = Math.round(cw * DPR); canvas.height = Math.round(ch * DPR);
    SCALE = canvas.height / H; W = canvas.width / SCALE;
    canvas._logicalW = W;
  }
  window.addEventListener('resize', resize); resize();

  // ---------- État ----------
  const G = {
    state: 'title', t: 0,
    hole: 0, strokes: 0, scores: [],
    course: null,
    ball: { x: 0, y: 0, vx: 0, vy: 0, rolling: false },
    lastShot: 0, lie: 'tee', facing: 1,
    wind: 0,
    cam: { x: -60, y: 0 },
    trail: [], hitTrees: new Set(),
    swingT: 0, benPose: { club: 0.2, mood: 'happy', arms: 'club' },
    drag: null,
    putt: null,
    speech: {}, particles: [],
    timers: [], hudMsg: '', hudMsgUntil: 0,
  };

  function later(sec, fn) { G.timers.push({ at: G.t + sec, fn }); }
  function say(who, text, dur = 3.4, opts = {}) { if (who === 'wife') dur += 2;
    // la longue réplique de Ben (« j'ai pas forcé… ça c'est mes clubs… ») reste le temps de la lire en entier
    if (who === 'ben' && LINES.pos.includes(text)) dur = Math.max(dur, 8); G.speech[who] = { text, until: G.t + dur, start: G.t, ...opts }; }
  function wifeClap(dur = 5) { say('wife', LINES.wifeClap[clapI++ % LINES.wifeClap.length], dur, { clap: true }); }
  // Ben jette sa casquette (mauvais coup)
  function throwCap() { G.benPose = { arms: 'throw', mood: 'sad', capT0: G.t }; }
  function benPoseNow() { const p = { ...G.benPose, t: G.t }; if (p.capT0 !== undefined) p.capT = G.t - p.capT0; return p; }
  // message adressé à Ben (bannière bien visible)
  function shout(text, dur = 4) { G.shout = { text, until: G.t + dur, start: G.t }; }
  function hudMsg(text, dur = 2.5) { G.hudMsg = text; G.hudMsgUntil = G.t + dur; }

  // ---------- Terrain (vue de côté) ----------
  const PPM = 4.2; // pixels par mètre
  const GRAV = 9.81;
  function terrainH(x) {
    const p = G.course.terrain;
    if (x <= p[0][0]) return p[0][1];
    for (let i = 1; i < p.length; i++) {
      if (x <= p[i][0]) {
        const [x0, h0] = p[i - 1], [x1, h1] = p[i];
        const u = (x - x0) / (x1 - x0), s = (1 - Math.cos(u * Math.PI)) / 2;
        return h0 + (h1 - h0) * s;
      }
    }
    return p[p.length - 1][1];
  }
  function slopeAt(x) { return (terrainH(x + 0.25) - terrainH(x - 0.25)) / 0.5; }
  function waterAt(x) { return G.course.water.find(w => x >= w.from && x <= w.to); }
  function surfaceAt(x) {
    const c = G.course;
    if (x > c.ob || x < -45) return 'ob';
    const w = waterAt(x); if (w && terrainH(x) < w.level) return 'water';
    if (x >= -6 && x <= 6) return 'tee';
    for (const z of c.zones) if (x >= z.from && x <= z.to) return z.type;
    return 'fairway';
  }
  const LIE = {
    tee: { e: 0.38, mu: 0.15, roll: 2.6, power: 1, label: 'Départ' },
    fairway: { e: 0.38, mu: 0.15, roll: 2.6, power: 1, label: 'Fairway' },
    rough: { e: 0.2, mu: 0.35, roll: 6.5, power: 0.9, label: 'Rough (-10% de puissance)' },
    bunker: { e: 0, mu: 1, roll: 99, power: 0.9, label: 'Bunker (-10% de puissance)' },
    green: { e: 0.28, mu: 0.12, roll: 1.6, power: 1, label: 'Green' },
  };

  // ---------- Démarrage / trous ----------
  const HOLES = [...COURSES, BONUS_COURSE];
  // Version de test (lien avec ?bonus=1) : le trou bonus s'ouvre même sans finir sous le par.
  // ?bonus=direct : on démarre directement sur le trou bonus. Sans paramètre : règle normale.
  const BONUS_PARAM = new URLSearchParams(location.search).get('bonus');
  const TEST_BONUS = !!BONUS_PARAM;
  // Scène du couple de golfeurs âgés : au départ du trou 2 OU du trou 3 (1 chance sur 3 chacun), ou aucun.
  // Lien de test : ?couple=2 ou ?couple=3 force la scène sur ce trou.
  const COUPLE_PARAM = parseInt(new URLSearchParams(location.search).get('couple'), 10);
  // Panne de l'Espace entre deux trous. Lien de test : ?panne=1 (entre trous 1 et 2), ?panne=2 (entre 2 et 3).
  const PANNE_PARAM = parseInt(new URLSearchParams(location.search).get('panne'), 10);
  // Plateau de fruits de mer entre deux trous. Lien de test : ?repas=1 (entre trous 1 et 2), ?repas=2 (entre 2 et 3).
  const REPAS_PARAM = parseInt(new URLSearchParams(location.search).get('repas'), 10);
  const holeTitle = i => HOLES[i].bonus ? 'Parcours secret' : `Trou ${i + 1} / ${COURSES.length}`;
  const SCENE_KEY = 'benGolfLastScene';
  function lastScene() { try { return localStorage.getItem(SCENE_KEY) || 'none'; } catch (e) { return 'none'; } }
  function setLastScene(v) { try { localStorage.setItem(SCENE_KEY, v); } catch (e) {} }
  function startGame() {
    G.hole = 0; G.scores = [];
    G.stats = { bunkers: 0, splashes: 0, obs: 0, trees: 0, squirrels: 0 };
    G.mulliganUsed = false;
    // une seule scène par partie, retirée au sort à chaque nouvelle partie (même en rejouant sans recharger) :
    // 10 % rien, le reste partagé entre 3 scènes : le couple âgé (départ du trou 2 ou 3), la panne de l'Espace
    // et le plateau de fruits de mer (ces deux-là entre les trous 1-2 ou 2-3). Normalement 30 / 30 / 30.
    // La scène vue à la partie précédente tombe à 10 % et les deux autres montent à 40 % chacune.
    // La dernière scène vue est retenue dans le téléphone (localStorage), même après rechargement.
    const last = lastScene();
    const names = ['couple', 'panne', 'repas'];
    const probs = names.map(n => names.includes(last) ? (n === last ? 0.10 : 0.40) : 0.30);
    setLastScene('none');
    G.eldersHole = -1; G.interType = null; G.interAfter = -1;
    let pick = null;
    if (COUPLE_PARAM === 2 || COUPLE_PARAM === 3) G.eldersHole = COUPLE_PARAM - 1;
    else if (PANNE_PARAM === 1 || PANNE_PARAM === 2) { G.interType = 'panne'; G.interAfter = PANNE_PARAM - 1; }
    else if (REPAS_PARAM === 1 || REPAS_PARAM === 2) { G.interType = 'repas'; G.interAfter = REPAS_PARAM - 1; }
    else {
      let r = Math.random();
      for (let k = 0; k < 3; k++) { if (r < probs[k]) { pick = names[k]; break; } r -= probs[k]; }
    }
    if (pick === 'couple') G.eldersHole = Math.random() < 0.5 ? 1 : 2;
    else if (pick) G.interType = pick;
    G.meal = null;
    G.eld = null; G.car = null;
    $('screen-title').classList.add('hidden');
    $('screen-end').classList.add('hidden');
    $('screen-xmas').classList.add('hidden');
    startHole(BONUS_PARAM === 'direct' ? COURSES.length : 0);
  }

  function startHole(i) {
    G.hole = i; G.course = HOLES[i];
    G.snap = null; G.duck = null; G.sq = null;
    if (i === 0) { stratPlayed = false; failPlayed = false; bunkerI = 0; }
    G.strokes = 0;
    const c = G.course;
    G.wind = +(c.wind[0] + Math.random() * (c.wind[1] - c.wind[0])).toFixed(1) * (Math.random() < 0.5 ? -1 : 1);
    G.ball = { x: 0, y: terrainH(0), vx: 0, vy: 0, rolling: false };
    G.lastShot = 0; G.lie = 'tee'; G.facing = 1;
    G.cam.x = -60; G.cam.y = terrainH(0) - 2;
    G.trail = []; G.putt = null; G.speech = {}; G.particles = [];
    G.benPose = { club: 0.2, mood: 'happy', arms: 'club' };
    G.state = 'intro';
    const kmh = Math.round(Math.abs(G.wind) * 3.6);
    showCard(`
      <h2>${holeTitle(i)}</h2>
      <div class="course">${c.name}</div>
      <div class="facts"><span class="fact">Par ${c.par}</span><span class="fact">${c.flag} m</span><span class="fact">Vent ${kmh} km/h ${G.wind > 0 ? '→' : G.wind < 0 ? '←' : ''}</span></div>
      <p class="note">${c.tagline}</p>`, 'Au départ !', () => {
      if (i === G.eldersHole) { G.eldersHole = -1; return startElders(); }
      G.state = 'aim';
      // clin d'œil au départ des trous 2 (plan d'eau) et 3 (par 5) ; Adeline encourage ensuite
      const benLine = i === 1 ? LINES.benHole2 : i === 2 ? LINES.benHole3 : null;
      if (benLine) { later(0.3, () => say('ben', benLine, 3)); later(2.4, () => say('wife', nextWife())); }
      else later(0.6, () => say('wife', nextWife()));
    });
    updateHud();
  }

  function showCard(html, btn, cb) {
    $('card-content').innerHTML = html;
    $('card-btn').textContent = btn;
    $('screen-card').classList.remove('hidden');
    $('hud').classList.remove('hidden');
    $('card-btn').onclick = () => { Sound.sfx.click(); $('screen-card').classList.add('hidden'); cb && cb(); };
  }

  function fmtPar(n) { return n === 0 ? 'Par' : (n > 0 ? '+' + n : '' + n); }
  function totalVsPar() { return G.scores.filter(s => !s.bonus).reduce((a, s) => a + s.strokes - s.par, 0); }

  function updateHud() {
    const c = G.course; if (!c) return;
    $('hud-hole').textContent = c.bonus ? 'Parcours secret' : `Trou ${G.hole + 1}/${COURSES.length}`;
    let info = `Par ${c.par}`;
    if (G.state !== 'title' && G.putt == null) info += ` · Drapeau ${Math.max(0, Math.round(Math.abs(c.flag - G.ball.x)))} m`;
    if (G.putt) info += ` · Trou à ${Math.hypot(G.putt.x - c.green.hole.x, G.putt.y - c.green.hole.y).toFixed(1)} m`;
    $('hud-info').textContent = info;
    $('hud-strokes').textContent = `Coups : ${G.strokes}`;
    $('hud-total').textContent = `Total : ${fmtPar(totalVsPar())}`;
    $('hud-msg').textContent = G.t < G.hudMsgUntil ? G.hudMsg : '';
  }

  // ---------- Approche : tir ----------
  function aimFromDrag() {
    const d = G.drag; if (!d) return null;
    const dx = d.sx - d.cx, dy = d.sy - d.cy;
    const len = Math.hypot(dx, dy);
    const power = Math.min(1, len / (H * 0.32));
    let ang = Math.atan2(-dy, dx); // monde : y vers le haut
    const dir = Math.cos(ang) >= 0 ? 1 : -1;
    let elev = dir > 0 ? ang : Math.PI - ang; // angle au-dessus de l'horizontale
    if (elev > Math.PI) elev -= 2 * Math.PI;
    elev = Math.max(0.17, Math.min(1.45, elev)); // toujours un minimum de loft (10°)
    return { power, dir, elev, len };
  }

  function shoot(a) {
    const lie = LIE[G.lie] || LIE.fairway;
    const v = a.power * 50 * lie.power;
    G.facing = a.dir;
    G.swingT = 0.001;
    G.state = 'swing';
    G.pendingShot = { vx: Math.cos(a.elev) * v * a.dir, vy: Math.sin(a.elev) * v, power: a.power };
    Sound.sfx.whoosh();
  }

  function launch() {
    const s = G.pendingShot;
    // pour le mulligan : où était la balle avant ce coup
    G.snap = { x: G.ball.x, lie: G.lie, strokes: G.strokes, facing: G.facing, bad: false };
    G.strokes++; G.lastShot = G.ball.x;
    G.ball.vx = s.vx; G.ball.vy = s.vy; G.ball.rolling = false; G.ball.y = terrainH(G.ball.x) + 0.05;
    if (G.lie === 'bunker') { Sound.sfx.sand(); puff(G.ball.x, '#e8d39a'); }
    Sound.sfx.hit(0.4 + s.power * 0.6);
    G.trail = []; G.hitTrees = new Set();
    G.state = 'flight';
    updateHud();
  }

  function stepFlight(dt) {
    const b = G.ball, c = G.course;
    const sub = 8, h = dt / sub;
    for (let k = 0; k < sub; k++) {
      if (G.state !== 'flight') return;
      if (!b.rolling) {
        b.vy -= GRAV * h;
        b.vx += G.wind * 0.22 * h;
        b.x += b.vx * h; b.y += b.vy * h;
        // arbres
        c.trees.forEach((tr, i) => {
          if (G.hitTrees.has(i) || G.state !== 'flight') return;
          const cy = terrainH(tr.x) + tr.h;
          if (Math.hypot(b.x - tr.x, b.y - cy) < tr.r) {
            G.hitTrees.add(i);
            G.stats.trees++; if (G.snap) G.snap.bad = true;
            if (G.stats.squirrels === 0 || Math.random() < 0.35) { squirrel(tr); return; }
            b.vx *= -0.25; b.vy = Math.min(b.vy, 0) * 0.3 - 1;
            Sound.sfx.leaves(); puff(b.x, '#3e9a3a', b.y);
            hudMsg('Dans les branches !');
          }
        });
        if (G.state !== 'flight') return;
        // eau
        const w = waterAt(b.x);
        if (w && b.y <= w.level && terrainH(b.x) < w.level) { return splash(); }
        const gy = terrainH(b.x);
        if (b.y <= gy) {
          const surf = surfaceAt(b.x);
          if (surf === 'ob') return outOfBounds();
          b.y = gy;
          if (surf === 'bunker') { b.vx = b.vy = 0; Sound.sfx.sand(); puff(b.x, '#e8d39a'); return rest(); }
          const L = LIE[surf] || LIE.fairway;
          const s = slopeAt(b.x), nl = Math.hypot(s, 1);
          const nx = -s / nl, ny = 1 / nl;
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            const tx = ny, ty = -nx; // tangente
            let vt = b.vx * tx + b.vy * ty;
            vt *= (1 - L.mu);
            const vnOut = -vn * L.e;
            b.vx = tx * vt + nx * vnOut; b.vy = ty * vt + ny * vnOut;
            if (-vn > 3) Sound.sfx.bounce(-vn / 6);
            if (vnOut < 1.6) { b.rolling = true; b.vx = vt * tx; b.vy = 0; }
          }
        }
        if (b.x > c.ob + 80 || b.x < -120) return outOfBounds();
      } else {
        const surf = surfaceAt(b.x);
        if (surf === 'ob') return outOfBounds();
        if (surf === 'water') return splash();
        if (surf === 'bunker') { b.vx = 0; Sound.sfx.sand(); return rest(); }
        const L = LIE[surf] || LIE.fairway;
        const s = slopeAt(b.x);
        const gAcc = -GRAV * s / Math.sqrt(1 + s * s) * 0.6;
        const sign = Math.sign(b.vx);
        b.vx += gAcc * h;
        const fr = L.roll * h;
        if (Math.abs(b.vx) <= fr) {
          b.vx = 0;
          if (Math.abs(gAcc) < L.roll) return rest();
        } else b.vx -= Math.sign(b.vx) * fr;
        b.x += b.vx * h; b.y = terrainH(b.x);
        // chip-in !
        if (surf === 'green' && Math.abs(b.x - c.flag) < 0.35 && Math.abs(b.vx) < 5) return chipIn();
        if (sign !== 0 && Math.abs(b.vx) < 0.15 && Math.abs(gAcc) < L.roll) { b.vx = 0; return rest(); }
      }
    }
    if (G.t % 0.03 < dt) G.trail.push([b.x, b.y]);
  }

  function rest() {
    const b = G.ball;
    G.state = 'rest';
    const surf = surfaceAt(b.x);
    G.lie = surf;
    if (surf === 'green') {
      const inReg = G.strokes <= G.course.par - 2;
      hudMsg('Sur le green !');
      G.benPose = { arms: 'up', mood: 'happy' };
      if (inReg) { say('ben', nextPos()); Sound.sfx.applause(1.5); later(0.4, () => wifeClap(3)); }
      else say('wife', LINES.wifeGreen);
      later(2.4, toPutting);
      return;
    }
    G.benPose = { club: 2.4, mood: surf === 'bunker' || surf === 'rough' ? 'sad' : 'happy', arms: 'club' };
    hudMsg(LIE[surf] ? LIE[surf].label : '');
    if (surf === 'bunker') {
      G.stats.bunkers++;
      if (G.stats.bunkers % 2 === 1) later(0.3, () => say('ben', LINES.benBunker, 3.2));
      // 2e bunker de la partie : la réplique du Père Noël (sauf si la vidéo du stratège n'a pas encore été vue)
      if (G.stats.bunkers === 2 && stratPlayed) later(0.9, () => say('wife', LINES.wifeBunker2));
      else later(0.6, () => badShotWife('bunker'));
    }
    if ((surf === 'bunker' || surf === 'rough') && G.snap) G.snap.bad = true;
    if (surf === 'rough' && G.ball.x > G.course.flag) later(0.6, () => say('wife', LINES.wifePast));
    else if (surf === 'rough' && G.ball.x > 0 && Math.random() < 0.6) later(0.6, () => say('wife', nextConsole()));
    later(1.2, () => {
      if (G.strokes >= 10) return pickUp();
      G.facing = G.course.flag >= b.x ? 1 : -1;
      G.benPose = { club: 0.2, mood: 'happy', arms: 'club' };
      G.state = 'aim';
      updateHud();
    });
  }

  function penaltyReturn(fromWater) {
    G.strokes++;
    const b = G.ball;
    b.x = G.lastShot; b.y = terrainH(b.x); b.vx = b.vy = 0; b.rolling = false;
    // 2e plouf d'affilée depuis le même endroit : zone de drop de l'autre côté de l'eau
    let dropped = false;
    if (fromWater && G.lastWater) {
      G.waterCount = (G.waterFrom === G.lastShot) ? (G.waterCount || 1) + 1 : 1;
      G.waterFrom = G.lastShot;
      if (G.waterCount >= 2) {
        const w = G.lastWater;
        b.x = G.course.flag > w.to ? w.to + 4 : w.from - 4; b.y = terrainH(b.x);
        G.lastShot = b.x; G.waterCount = 0; G.waterFrom = null; dropped = true;
      }
    }
    G.lie = surfaceAt(b.x); if (G.lie === 'ob' || G.lie === 'water') G.lie = 'fairway';
    G.facing = G.course.flag >= b.x ? 1 : -1;
    G.benPose = { club: 0.2, mood: 'happy', arms: 'club' };
    G.trail = [];
    hudMsg(dropped ? 'Zone de drop : +1 coup' : 'Pénalité : +1 coup', 3);
    if (dropped) later(0.5, () => say('wife', "Zone de drop ! J'ai négocié avec l'arbitre, mon chéri.", 4));
    updateHud();
    if (G.strokes >= 10) return pickUp();
    G.state = 'aim';
  }

  function outOfBounds() {
    G.state = 'ob';
    hudMsg('Hors-limites !', 3);
    Sound.sfx.sadTrombone();
    G.stats.obs++; if (G.snap) G.snap.bad = true;
    throwCap();
    later(0.4, () => shout(nextNeg(), 3.8));
    later(3.6, penaltyReturn);
    later(4.0, () => badShotWife('ob'));
  }

  // Le canard de service va chercher la balle (plouf suivants, sans vidéo)
  function duckFetch(w, bx) {
    if (!w) { penaltyReturn(true); return; }
    G.state = 'duck';
    const home = w.from + (w.to - w.from) * (0.5 + 0.3 * Math.sin(G.t * 0.3));
    G.duck = { w, from: home, to: Math.max(w.from + 2, Math.min(w.to - 2, bx)), t0: G.t };
    hudMsg('Le canard de service va chercher la balle…', 3);
    later(1.5, () => Sound.sfx.quack());
    later(3.0, () => {
      G.duck = null;
      penaltyReturn(true);
      if (!G.speech.wife || G.speech.wife.until < G.t) later(0.4, () => say('wife', LINES.wifeWater));
    });
  }
  function duckPos(w) {
    const d = G.duck;
    if (!d || d.w !== w) return { x: w.from + (w.to - w.from) * (0.5 + 0.3 * Math.sin(G.t * 0.3)), dive: 0, ball: false };
    const e = G.t - d.t0;
    const u = Math.min(1, e / 1.1), s = u * u * (3 - 2 * u);
    const dive = e > 1.1 && e < 1.5 ? Math.sin((e - 1.1) / 0.4 * Math.PI) : 0;
    return { x: d.from + (d.to - d.from) * s, dive, ball: e >= 1.4, dir: d.to >= d.from ? 1 : -1 };
  }

  // Un écureuil intercepte la balle dans l'arbre, puis la laisse tomber au pied
  function squirrel(tr) {
    const b = G.ball;
    G.state = 'squirrel';
    G.stats.squirrels++;
    b.vx = b.vy = 0;
    G.sq = { tr, t0: G.t, side: b.x >= tr.x ? 1 : -1, drop: false };
    Sound.sfx.squeak();
    hudMsg('Un écureuil a intercepté la balle !', 3);
    if (G.stats.squirrels === 1) later(0.8, () => say('wife', LINES.wifeSquirrel, 3.4));
    later(1.6, () => {
      let x = tr.x + G.sq.side * tr.r * 0.4;
      const surf = surfaceAt(x); if (surf === 'water' || surf === 'ob' || waterAt(x)) x = tr.x;
      b.x = x; G.sq.drop = true; b.vy = 0;
      Sound.sfx.squeak();
    });
  }
  function stepSquirrel(dt) {
    const b = G.ball, sq = G.sq; if (!sq) return;
    if (!sq.drop) {
      const tr = sq.tr;
      b.x = tr.x + sq.side * tr.r * 0.4; b.y = terrainH(tr.x) + tr.h + tr.r * 0.15;
      return;
    }
    b.vy -= GRAV * dt * 1.7; b.y += b.vy * dt * 1.7;
    const gy = terrainH(b.x);
    if (b.y <= gy) { b.y = gy; b.vy = 0; sq.gone = G.t; G.state = 'rest-sq'; later(0.4, () => { G.sq = null; rest(); }); }
  }

  // ---------- Mulligan (une fois par partie) ----------
  function canMulligan() { return !G.mulliganUsed && G.state === 'aim' && !G.putt && G.snap && G.snap.bad; }
  function mulligan() {
    if (!canMulligan()) return;
    const s = G.snap, b = G.ball;
    G.mulliganUsed = true;
    b.x = s.x; b.y = terrainH(s.x); b.vx = b.vy = 0; b.rolling = false;
    G.lie = s.lie; G.strokes = s.strokes; G.facing = s.facing; G.lastShot = s.x;
    G.snap = null; G.trail = []; G.waterCount = 0; G.waterFrom = null;
    G.benPose = { arms: 'thumb', mood: 'happy' };
    say('ben', LINES.mulligan, 5);
    hudMsg('Mulligan : le coup ne compte pas !', 3);
    Sound.sfx.pop();
    later(1.2, () => { if (G.state === 'aim') G.benPose = { club: 0.2, mood: 'happy', arms: 'club' }; });
    updateHud();
  }

  function splash() {
    G.state = 'splash';
    const b = G.ball; const w = waterAt(b.x); G.lastWater = w; b.y = w ? w.level : b.y;
    Sound.sfx.splash();
    for (let i = 0; i < 26; i++) G.particles.push({ wx: b.x, wy: b.y, vx: (Math.random() - 0.5) * 10, vy: 4 + Math.random() * 9, life: 1.2, col: i % 3 ? '#7fd0ff' : '#fff', r: 2 + Math.random() * 2.5 });
    G.benPose = { arms: 'head', mood: 'wow' };
    hudMsg('PLOUF !', 3);
    G.stats.splashes++; if (G.snap) G.snap.bad = true;
    // vidéo seulement au 1er plouf de la partie ; ensuite, simple commentaire d'Adeline
    if (!failPlayed) { failPlayed = true; later(1.3, playFailVideo); }
    else later(0.9, () => duckFetch(w, b.x));
  }

  function playFailVideo() {
    const wrap = $('video-wrap'), v = $('fail-video');
    G.state = 'video';
    wrap.classList.remove('hidden');
    Sound.duck(true);
    v.currentTime = 0; v.muted = false;
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      v.pause(); wrap.classList.add('hidden'); Sound.duck(false);
      v.onended = v.onerror = null;
      penaltyReturn(true);
      if (!G.speech.wife || G.speech.wife.until < G.t) later(0.4, () => say('wife', LINES.wifeWater));
    };
    v.onended = finish; v.onerror = finish;
    const p = v.play();
    if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(finish); });
    // garde-fou si la vidéo ne se charge pas
    later(30, finish);
  }

  function chipIn() {
    G.state = 'holed-approach';
    G.ball.vx = 0;
    Sound.sfx.cup(); Sound.sfx.applause(2.5); Sound.sfx.fanfare();
    confetti();
    G.benPose = { arms: 'up', mood: 'happy', jump: true };
    say('ben', nextPos(), 3.5);
    later(0.5, () => wifeClap(3));
    later(3.2, () => finishHole(G.strokes === 1 ? 'TROU EN UN !!!' : 'Chip-in !'));
  }

  function pickUp() {
    G.state = 'pickup';
    G.strokes = 10;
    throwCap();
    shout(nextNeg(), 3.5);
    hudMsg('10 coups : on ramasse la balle !', 3.5);
    later(3.5, () => finishHole());
  }

  // ---------- Putting (vue de dessus) ----------
  function toPutting() {
    const c = G.course, gr = c.green;
    const d = G.ball.x - c.flag;
    let dist = Math.max(1.2, Math.abs(d));
    const a = (d < 0 ? Math.PI : 0) + (Math.random() - 0.5) * 0.9;
    let x = gr.hole.x + Math.cos(a) * dist, y = gr.hole.y + Math.sin(a) * dist;
    const q = (x * x) / (gr.rx * gr.rx) + (y * y) / (gr.ry * gr.ry);
    if (q > 0.72) { const k = Math.sqrt(0.72 / q); x *= k; y *= k; }
    // pas dans un obstacle
    for (let tries = 0; tries < 20 && hitsObstacle(x, y, 0.4); tries++) { x += (gr.hole.x - x) * 0.15 + 0.3; y += 0.4; }
    G.putt = { x, y, vx: 0, vy: 0, moving: false, lipped: false, sink: 0 };
    G.snap = null;
    G.state = 'putt-aim';
    G.trail = [];
    updateHud();
  }
  function hitsObstacle(x, y, r) {
    return G.course.green.obstacles.some(o => o.type === 'circle' ? Math.hypot(x - o.x, y - o.y) < o.r + r
      : (x > o.x - r && x < o.x + o.w + r && y > o.y - r && y < o.y + o.h + r));
  }

  function greenView() {
    const gr = G.course.green;
    const k = Math.min((W - 60) / (2 * gr.rx + 3), (H - 100) / (2 * gr.ry + 2.5));
    return { k, cx: W / 2, cy: H / 2 + 22 };
  }

  function puttAim() {
    const d = G.drag; if (!d) return null;
    const dx = d.sx - d.cx, dy = d.sy - d.cy;
    const len = Math.hypot(dx, dy);
    if (len < 2) return null;
    return { power: Math.min(1, len / (H * 0.38)), ux: dx / len, uy: dy / len };
  }

  function putt(a) {
    const p = G.putt; const sp = a.power * 7.5;
    p.vx = a.ux * sp; p.vy = a.uy * sp; p.moving = true; p.lipped = false;
    G.strokes++; Sound.sfx.putt();
    G.state = 'putt-roll'; G.trail = [];
    updateHud();
  }

  function stepPutt(dt) {
    const p = G.putt, gr = G.course.green;
    const sub = 10, h = dt / sub;
    for (let k = 0; k < sub; k++) {
      if (G.state !== 'putt-roll') return;
      let sp = Math.hypot(p.vx, p.vy);
      // pente
      p.vx += gr.slope.x * h; p.vy += gr.slope.y * h;
      // frottement
      sp = Math.hypot(p.vx, p.vy);
      const fr = 1.15 * h;
      if (sp <= fr) { p.vx = p.vy = 0; } else { p.vx -= p.vx / sp * fr; p.vy -= p.vy / sp * fr; }
      // attraction du trou
      const hx = gr.hole.x - p.x, hy = gr.hole.y - p.y, hd = Math.hypot(hx, hy);
      if (hd < 0.4 && sp < 1.4) { p.vx += hx / hd * 3 * h; p.vy += hy / hd * 3 * h; }
      p.x += p.vx * h; p.y += p.vy * h;
      sp = Math.hypot(p.vx, p.vy);
      if (hd < 0.22) {
        if (sp < 2.3) return holed();
        if (!p.lipped) { p.lipped = true; const r = (Math.random() < 0.5 ? -1 : 1) * 0.5; const c = Math.cos(r), s = Math.sin(r); [p.vx, p.vy] = [(p.vx * c - p.vy * s) * 0.7, (p.vx * s + p.vy * c) * 0.7]; Sound.sfx.wall(); hudMsg('Lèvre ! Trop fort !'); }
      } else if (hd > 0.5) p.lipped = false;
      // bord elliptique (bordure mini-golf)
      const q = (p.x * p.x) / (gr.rx * gr.rx) + (p.y * p.y) / (gr.ry * gr.ry);
      if (q > 1) {
        let nx = p.x / (gr.rx * gr.rx), ny = p.y / (gr.ry * gr.ry); const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
        const vn = p.vx * nx + p.vy * ny;
        if (vn > 0) { p.vx -= 1.65 * vn * nx; p.vy -= 1.65 * vn * ny; if (vn > 0.4) Sound.sfx.wall(); }
        const s = 1 / Math.sqrt(q); p.x *= s * 0.999; p.y *= s * 0.999;
      }
      // obstacles
      const br = 0.11;
      gr.obstacles.forEach(o => {
        let cx, cy;
        if (o.type === 'circle') { cx = o.x; cy = o.y; const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy); if (d < o.r + br) bounceOff(p, dx / d, dy / d, o.r + br - d); }
        else {
          cx = Math.max(o.x, Math.min(o.x + o.w, p.x)); cy = Math.max(o.y, Math.min(o.y + o.h, p.y));
          const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
          if (d < br && d > 1e-6) bounceOff(p, dx / d, dy / d, br - d);
        }
      });
      if (Math.hypot(p.vx, p.vy) < 0.05 && Math.hypot(gr.slope.x, gr.slope.y) < 0.4) {
        p.vx = p.vy = 0; p.moving = false;
        G.state = 'putt-rest';
        updateHud();
        later(0.7, () => {
          if (G.strokes >= 10) return pickUp();
          G.state = 'putt-aim';
          if (Math.random() < 0.45) say('wife', nextWife());
        });
        return;
      }
    }
    if (G.t % 0.04 < dt) { G.trail.push([p.x, p.y]); if (G.trail.length > 60) G.trail.shift(); }
    updateHud();
  }
  function bounceOff(p, nx, ny, pen) {
    const vn = p.vx * nx + p.vy * ny;
    if (vn < 0) { p.vx -= 1.7 * vn * nx; p.vy -= 1.7 * vn * ny; Sound.sfx.wall(); }
    p.x += nx * pen; p.y += ny * pen;
  }

  function holed() {
    const p = G.putt, gr = G.course.green;
    p.x = gr.hole.x; p.y = gr.hole.y; p.vx = p.vy = 0; p.sink = 1;
    G.state = 'holed';
    Sound.sfx.cup();
    const diff = G.strokes - G.course.par;
    if (diff <= 0) { later(0.3, () => { Sound.sfx.applause(2); Sound.sfx.fanfare(); }); confetti(); }
    else later(0.4, () => Sound.sfx.sadTrombone());
    later(2.2, () => finishHole());
  }

  function scoreLabel(diff, strokes) {
    if (strokes === 1) return 'TROU EN UN !!!';
    if (diff <= -3) return 'Albatros !!!';
    return ({ '-2': 'Eagle !', '-1': 'Birdie !', '0': 'Par !', '1': 'Bogey', '2': 'Double bogey' })[diff] || (diff >= 3 ? 'Triple bogey (et +)' : 'Par !');
  }

  function finishHole(forced) {
    const c = G.course;
    G.scores[G.hole] = { name: c.name, par: c.par, strokes: G.strokes, bonus: !!c.bonus };
    const diff = G.strokes - c.par;
    const label = forced || scoreLabel(diff, G.strokes);
    const good = diff <= 0;

    G.state = 'result';
    // animations : saut de joie sous le par, casquette jetée sur un gros raté, Adeline applaudit
    if (good) G.benPose = { arms: 'up', mood: 'happy', jump: diff < 0 };
    else if (diff >= 2) { if (G.benPose.capT0 === undefined) throwCap(); later(0.8, () => say('wife', LINES.wifeDouble, 9999)); }
    else G.benPose = { arms: 'head', mood: 'sad' };
    if (good) later(0.5, () => wifeClap(9999));
    // le message (bulle de Ben ou bannière) reste affiché avec la carte de score, jusqu'au clic
    if (good) say('ben', nextPos(), 9999); else shout(nextNeg(), 9999);
    const quips = good
      ? ['Faut-il prévenir la Ryder Cup ?', 'Ben, la légende continue.', 'Propre. Très propre.']
      : ['Ça arrive aux meilleurs. Si si.', 'On dira que c\'était le vent.', 'Le parcours était mal rangé.'];
    // après le 3e trou : trou bonus secret si Ben est sous le par
    const unlock = G.hole === COURSES.length - 1 && (totalVsPar() < 0 || TEST_BONUS);
    const isLast = c.bonus || (G.hole === COURSES.length - 1 && !unlock);
    updateHud();
    later(1.2, () => showCard(`
      <h2>${c.name}</h2>
      <div class="result ${good ? '' : 'bad'}">${label}</div>
      <div class="facts"><span class="fact">${G.strokes} coup${G.strokes > 1 ? 's' : ''}</span><span class="fact">Par ${c.par}</span><span class="fact">${fmtPar(diff)}</span></div>
      ${unlock ? '<p class="unlock">🔓 Sous le par : parcours secret débloqué !</p>' : `<p class="note">${quips[Math.floor(Math.random() * quips.length)]}</p>`}`,
      isLast ? 'Carte de score' : unlock ? 'Parcours secret !' : 'Trou suivant', () => { G.shout = null; delete G.speech.ben; isLast ? endGame() : nextHole(G.hole + 1); }));
  }

  function endGame() {
    G.state = 'end';
    $('hud').classList.add('hidden');
    const main = G.scores.filter(s => !s.bonus), bonus = G.scores.find(s => s && s.bonus);
    const tot = main.reduce((a, s) => a + s.strokes, 0), par = main.reduce((a, s) => a + s.par, 0);
    const rows = main.map((s, i) => `<tr><td>${i + 1}</td><td class="course">${s.name}</td><td>${s.par}</td><td>${s.strokes}</td><td>${fmtPar(s.strokes - s.par)}</td></tr>`).join('');
    const bonusRow = bonus ? `<tr class="bonus"><td>★</td><td class="course">Parcours secret · Crans-Montana <small>(hors total)</small></td><td>${bonus.par}</td><td>${bonus.strokes}</td><td>${fmtPar(bonus.strokes - bonus.par)}</td></tr>` : '';
    $('scorecard').innerHTML = `<tr><th>#</th><th>Parcours</th><th>Par</th><th>Coups</th><th>±</th></tr>${rows}<tr class="total"><td></td><td class="course">Total</td><td>${par}</td><td>${tot}</td><td>${fmtPar(tot - par)}</td></tr>${bonusRow}`;
    const d = tot - par;
    const tr = trophyTitle(d);
    $('trophy').innerHTML = `<span class="cup">🏆</span><span><b>Trophée « ${tr[0]} »</b><br><small>${tr[1]}</small></span>`;
    $('best').innerHTML = bestScoreLine(d, tot);
    $('end-verdict').textContent = d < 0 ? 'Sous le par ! Crans-Montana n\'a qu\'à bien se tenir.' : d === 0 ? 'Pile le par. Pépère, comme d\'hab.' : d <= 4 ? 'Honorable. Les clubs y sont pour beaucoup.' : 'On est en 2026, il y a toujours une seconde chance !';
    $('xmas-text').innerHTML = XMAS_MESSAGE;
    $('screen-xmas').classList.add('hidden');
    $('screen-end').classList.remove('hidden');
    Sound.sfx.fanfare(); Sound.sfx.applause(2.5);
    confetti(); later(1.2, confetti);
  }

  // Titre du trophée selon la partie : [titre, explication]
  function trophyTitle(d) {
    const st = G.stats || {};
    if (d < 0) return ['Futur vainqueur à Crans-Montana', 'Sous le par. Les clubs sont fiers de toi.'];
    if (st.splashes >= 2) return ['Ami des poissons', `${st.splashes} visites au plan d'eau. Les canards t'ont adopté.`];
    if (st.bunkers >= 2) return ['Roi du bunker', `${st.bunkers} passages dans le sable. Les châteaux étaient magnifiques.`];
    if (st.squirrels >= 2) return ['Ami des écureuils', 'Ils t\'ont rendu toutes tes balles. Enfin presque.'];
    if (st.obs >= 2) return ['Grand explorateur', `${st.obs} sorties hors-limites. Tu as vu du pays.`];
    if (d === 0) return ['Monsieur Pépère', 'Pile le par, sans forcer. Comme d\'hab.'];
    if (st.trees >= 2) return ['Bûcheron de l\'année', `${st.trees} arbres visités. Ils s'en souviennent.`];
    return ['Golfeur du dimanche… et fier de l\'être', 'L\'important, c\'est le 19e trou.'];
  }
  // Meilleur score gardé sur le téléphone (localStorage)
  function bestScoreLine(d, tot) {
    const KEY = 'benGolfBest';
    let best = null;
    try { best = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const isNew = !best || d < best.d || (d === best.d && tot < best.tot);
    if (isNew) { try { localStorage.setItem(KEY, JSON.stringify({ d, tot, date: Date.now() })); } catch (e) {} }
    if (!best) return `⭐ Premier score enregistré sur ce téléphone : <b>${fmtPar(d)}</b> (${tot} coups)`;
    if (isNew) return `⭐ <b>Nouveau record !</b> L'ancien était ${fmtPar(best.d)} (${best.tot} coups)`;
    return `⭐ Ton record sur ce téléphone : <b>${fmtPar(best.d)}</b> (${best.tot} coups)`;
  }

  // Message de Noël (validé par Gilles)
  const XMAS_MESSAGE = "Que tes drives soient longs, tes putts courts, et tes balles loin de l'eau.<br>Joyeux Noël, champion !";

  // ---------- Particules ----------
  function puff(x, col, y) {
    const yy = y ?? terrainH(x);
    for (let i = 0; i < 14; i++) G.particles.push({ wx: x, wy: yy, vx: (Math.random() - 0.5) * 8, vy: Math.random() * 5, life: 0.8, col, r: 2 + Math.random() * 2 });
  }
  function confetti() {
    const cols = ['#e2453c', '#f2c230', '#1f7a35', '#3f86c6', '#fff'];
    for (let i = 0; i < 90; i++) G.particles.push({ sx: W / 2 + (Math.random() - 0.5) * 200, sy: H * 0.45, vx: (Math.random() - 0.5) * 520, vy: -200 - Math.random() * 320, life: 2.6, col: cols[i % 5], r: 3 + Math.random() * 3, spin: Math.random() * 6 });
  }
  function stepParticles(dt) {
    G.particles = G.particles.filter(p => {
      p.life -= dt;
      if (p.sx !== undefined) { p.vy += 500 * dt; p.vx *= 0.99; p.sx += p.vx * dt; p.sy += p.vy * dt; p.spin += dt * 8; }
      else { p.vy -= GRAV * dt; p.wx += p.vx * dt; p.wy += p.vy * dt; }
      return p.life > 0;
    });
  }

  // ---------- Entrées ----------
  function toLogical(e) { return { x: e.clientX * (W / window.innerWidth), y: e.clientY * (H / window.innerHeight) }; }
  canvas.addEventListener('pointerdown', e => {
    if (G.state !== 'aim' && G.state !== 'putt-aim') return;
    const p = toLogical(e);
    G.drag = { sx: p.x, sy: p.y, cx: p.x, cy: p.y, id: e.pointerId };
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!G.drag || e.pointerId !== G.drag.id) return;
    const p = toLogical(e); G.drag.cx = p.x; G.drag.cy = p.y;
    if (G.state === 'aim') {
      const a = aimFromDrag();
      if (a && a.power > 0.05) { G.facing = a.dir; G.benPose = { club: 0.2 - a.power * 2.6, mood: a.power > 0.85 ? 'wow' : 'happy', arms: 'club' }; }
    }
  });
  function endDrag(e) {
    if (!G.drag || (e && e.pointerId !== G.drag.id)) return;
    if (G.state === 'aim') {
      const a = aimFromDrag();
      if (a && a.power > 0.06) shoot(a); else G.benPose = { club: 0.2, mood: 'happy', arms: 'club' };
    } else if (G.state === 'putt-aim') {
      const a = puttAim();
      if (a && a.power > 0.03) putt(a);
    }
    G.drag = null;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { G.drag = null; });

  // Boutons : on réagit au "pointerup" (fiable sur mobile), avec un garde-fou anti double-déclenchement
  let lastTapT = 0; // partagé : évite le "clic fantôme" sur le bouton qui apparaît au même endroit
  function onTap(el, fn) {
    const h = e => { e.preventDefault(); e.stopPropagation(); const n = Date.now(); if (n - lastTapT < 380) return; lastTapT = n; fn(); };
    el.addEventListener('pointerup', h); el.addEventListener('click', h);
    el.addEventListener('pointerdown', e => e.stopPropagation());
  }
  // plein écran au premier contact avec l'écran (le navigateur exige un geste de l'utilisateur)
  function goFullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    try {
      const r = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen && el.webkitRequestFullscreen();
      if (r && r.then) r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
    } catch (e) { /* iOS : pas de plein écran, tant pis */ }
  }
  ['pointerup', 'touchend', 'click'].forEach(ev => document.addEventListener(ev, goFullscreen, true));
  onTap($('btn-open'), () => {
    Sound.init(); Sound.sfx.click(); Sound.startMusic();
    const el = document.documentElement;
    try {
      const r = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen && el.webkitRequestFullscreen();
      if (r && r.then) r.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
    } catch (e) { /* iOS : pas de plein écran, tant pis */ }
    // précharge la vidéo et la "débloque" pendant le geste (iOS refuse sinon le son plus tard)
    const v = $('fail-video');
    try { v.muted = false; const pr = v.play(); if (pr && pr.then) pr.then(() => { v.pause(); v.currentTime = 0; }).catch(() => {}); else v.pause(); } catch (e) {}
    $('screen-splash').classList.add('hidden');
    $('screen-title').classList.remove('hidden');
  });
  onTap($('btn-play'), () => { Sound.init(); Sound.sfx.click(); Sound.startMusic(); startGame(); });
  onTap($('btn-next-xmas'), () => { Sound.sfx.click(); $('screen-end').classList.add('hidden'); $('screen-xmas').classList.remove('hidden'); Sound.sfx.pop(); });
  onTap($('btn-replay'), () => {
    Sound.sfx.click();
    $('screen-xmas').classList.add('hidden'); $('screen-end').classList.add('hidden'); $('hud').classList.add('hidden');
    G.state = 'title'; G.putt = null; G.particles = []; G.shout = null; G.speech = {};
    $('screen-splash').classList.remove('hidden');
  });
  onTap($('btn-mulligan'), () => mulligan());
  onTap($('btn-music'), () => { Sound.init(); const on = Sound.toggleMusic(); $('btn-music').classList.toggle('off', !on); });
  onTap($('btn-sound'), () => { Sound.init(); const on = Sound.toggleSfx(); $('btn-sound').classList.toggle('off', !on); $('btn-sound').textContent = on ? '🔊' : '🔇'; });
  ['btn-music', 'btn-sound'].forEach(id => $(id).addEventListener('touchstart', e => e.stopPropagation(), { passive: true }));


  // ---------- Scène : le couple de golfeurs âgés ----------
  // Timeline (s) : 0 ils arrivent par la gauche · 2.2 Ben se retourne, « ? » · 5 jurons, Ben rouge et fumant,
  // ils s'arrêtent et sursautent · 8.4 « C'est possible de jouer tranquille ?! », nouveau sursaut · 10 demi-tour, sortie à gauche.
  const ELD = { turn: 2.2, ask: 2.4, swear: 5, swearEnd: 8.6, line: 8.6, jump2: 8.9, leave: 10.3, gap: 10 };
  function startElders() {
    G.state = 'elders';
    setLastScene('couple');
    G.benPose = { club: 0.2, mood: 'happy', arms: 'club' };
    G.eld = { t0: G.t, x: G.cam.x - 6, dir: 1, benFacing: 1, said: false, blush: false };
  }
  function stepElders(dt) {
    const E = G.eld, e = G.t - E.t0;
    const benX = G.ball.x - 1.6;
    if (e < ELD.swear) E.x = Math.min(benX - 15, E.x + 11 * dt);
    else if (e >= ELD.leave) { E.dir = -1; E.x -= 17 * dt; }
    if (e >= ELD.turn) E.benFacing = -1;
    if (e >= ELD.swear && !E.blush) { E.blush = true; say('wife', '', 4.6, { blush: true }); }
    if (e >= ELD.line && !E.said) { E.said = true; say('ben', LINES.elders, 3.4); }
    // sortis de l'écran par la gauche : Ben a la main
    if (E.dir < 0 && toSX(E.x) < -60) {
      G.eld = null;
      G.facing = 1; G.benPose = { club: 0.2, mood: 'happy', arms: 'club' };
      G.state = 'aim';
      later(0.4, () => say('wife', nextWife()));
      updateHud();
    }
  }
  function eldersBenPose() {
    const E = G.eld, e = G.t - E.t0;
    if (e < ELD.turn) return { club: 0.2, mood: 'happy', arms: 'club', t: G.t };
    if (e < ELD.swear) return { club: 0.2, mood: 'wow', arms: 'club', t: G.t };
    const red = Math.min(1, (e - ELD.swear) / 0.4) * (e > ELD.leave ? Math.max(0, 1 - (e - ELD.leave) / 1.5) : 1);
    if (e > ELD.leave + 1.5) return { club: 0.2, mood: 'sad', arms: 'club', t: G.t };
    return { club: 0.2, mood: 'angry', arms: 'club', t: G.t, red, steam: e < ELD.leave + 0.6 };
  }
  const hop = (e, at) => (e >= at && e < at + 0.5) ? Math.sin((e - at) / 0.5 * Math.PI) * 24 : 0;
  function drawElders(bp) {
    const E = G.eld, e = G.t - E.t0;
    const moving = e < ELD.swear ? E.x < G.ball.x - 1.6 - 15.01 : e >= ELD.leave;
    const shocked = e >= ELD.swear && e < ELD.leave;
    const jump = hop(e, ELD.swear + 0.05) + hop(e, ELD.jump2);
    // madame devant, monsieur et son chariot derrière (dans le sens de la marche à l'aller)
    const people = [{ x: E.x, female: true, ph: 0 }, { x: E.x - ELD.gap, female: false, ph: 1.7 }];
    people.forEach(p => {
      const sx = toSX(p.x), sy = toSY(terrainH(p.x));
      Chars.drawElder(ctx, sx, sy, 0.72, E.dir, { female: p.female, t: G.t, walk: moving ? G.t * 8 + p.ph : undefined, jump, shocked, cart: !p.female });
      // points d'exclamation de surprise
      const ex = (e >= ELD.swear && e < ELD.swear + 2) || (e >= ELD.jump2 - 0.2 && e < ELD.leave);
      if (ex) drawExclaim(sx + 2 * E.dir, sy - 92 - jump * 0.72, G.t - (e < ELD.leave - 1.5 ? E.t0 + ELD.swear : E.t0 + ELD.jump2 - 0.2));
    });
    // bulles de Ben
    const by = bp.y - 105;
    if (e >= ELD.ask && e < ELD.swear) Chars.bubble(ctx, bp.x, by, '?', { font: '34px "Luckiest Guy", sans-serif', maxW: 60, alpha: Math.min(1, (e - ELD.ask) * 6) });
    if (e >= ELD.swear && e < ELD.swearEnd) drawSwear(bp.x, by, e - ELD.swear);
  }
  function drawExclaim(x, y, age) {
    const pop = Math.min(1, age * 6) * (1 + Math.max(0, 0.3 - age) );
    ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop);
    ctx.strokeStyle = '#e2453c'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    [[-1, -0.5], [1, -0.5], [-1.2, 0.4], [1.2, 0.4]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(dx * 14, dy * 14); ctx.lineTo(dx * 21, dy * 21); ctx.stroke(); });
    ctx.font = '28px "Luckiest Guy", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = '#213'; ctx.strokeText('!!', 0, 2);
    ctx.fillStyle = '#f2c230'; ctx.fillText('!!', 0, 2);
    ctx.restore();
  }
  // bulle de jurons façon BD : explosion hérissée et symboles qui tremblent
  function drawSwear(x, y, age) {
    const pop = Math.min(1, age * 5);
    const cx = Math.max(100, Math.min(W - 100, x)), cy = y - 52;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, pop);
    const rx = 92, ry = 44, n = 22;
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = i / (n * 2) * Math.PI * 2, k = i % 2 ? 1 : 0.8 + 0.06 * Math.sin(i * 3.1);
      ctx.lineTo(Math.cos(a) * rx * (i % 2 ? 1.12 : k), Math.sin(a) * ry * (i % 2 ? 1.22 : k));
    }
    ctx.closePath();
    ctx.fillStyle = '#fff6d6'; ctx.strokeStyle = '#213'; ctx.lineWidth = 3; ctx.fill(); ctx.stroke();
    // queue vers Ben
    const tx = x - cx;
    ctx.beginPath(); ctx.moveTo(tx - 10, ry * 0.75); ctx.lineTo(tx, ry + 30); ctx.lineTo(tx + 10, ry * 0.75); ctx.fill(); ctx.stroke();
    ctx.fillRect(tx - 9, ry * 0.6, 18, 8);
    const sym = '#@$%&!*'.split(''), cols = ['#e2453c', '#213', '#7b2fbe', '#e2453c', '#1d3a8a', '#213', '#e2453c'];
    ctx.font = '30px "Luckiest Guy", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const step = 21, x0 = -(sym.length - 1) * step / 2;
    sym.forEach((c, i) => {
      const jx = Math.sin(G.t * 31 + i * 2) * 1.6, jy = Math.cos(G.t * 27 + i) * 1.6;
      ctx.save(); ctx.translate(x0 + i * step + jx, 4 + jy); ctx.rotate(Math.sin(i * 1.7) * 0.25);
      ctx.fillStyle = cols[i]; ctx.fillText(c, 0, 0); ctx.restore();
    });
    ctx.restore();
  }

  // ---------- Scène : la panne de l'Espace entre deux trous ----------
  // Tirage au fil de la partie : après le trou 1 (1 chance sur 2), sinon après le trou 2.
  // Jamais avant le trou bonus. Une seule scène par partie au total.
  function nextHole(i) {
    let go = false;
    if (G.interType) go = G.interAfter >= 0 ? G.interAfter === i - 1 : (i - 1 === 0 ? Math.random() < 0.5 : i - 1 === 1);
    if (go) { const t = G.interType; G.interType = null; G.interAfter = -1; return t === 'repas' ? startMeal(i) : startCar(i); }
    startHole(i);
  }
  const CAR = { stop: 3.4, out: 3.8, ben: 5.0, wife: 8.8, ben2: 11.6, tesla: 12.0, teslaStop: 14.4, card: 15.6, end: 19.4 };
  function startCar(next) {
    G.state = 'car'; G.car = { t0: G.t, next };
    setLastScene('panne');
    $('screen-card').classList.add('hidden');
    G.speech = {}; G.shout = null; G.particles = [];
    $('hud').classList.add('hidden');
  }
  function stepCar() {
    const C = G.car, e = G.t - C.t0;
    if (e >= CAR.end) { G.car = null; startHole(C.next); }
  }
  // position de la voiture : elle entre par la gauche, hoquette puis s'arrête au milieu
  function carX(e) {
    const x0 = -160, x1 = W * 0.47;
    if (e >= CAR.stop) return x1;
    const u = e / CAR.stop, k = 1 - Math.pow(1 - u, 2.2);
    const jerk = e > 2 ? Math.max(0, Math.sin((e - 2) * 14)) * 5 : 0;
    return x0 + (x1 - x0) * k - jerk;
  }
  // Renault Espace 1re génération (1984-1991), vue de profil, tournée vers la droite.
  // Monospace « monocorps » : capot court dans le prolongement du pare-brise très incliné, toit plat,
  // grande surface vitrée, bas de caisse gris foncé, phares rectangulaires. Repère : sol en (0,0), ~220 px de long.
  const ESPACE = '#16454d', ESPACE_L = '#2a6670', OUTL = '#0d1f22';
  function bodyPath() {
    ctx.beginPath();
    ctx.moveTo(-110, -14); ctx.lineTo(-111, -80); ctx.quadraticCurveTo(-110, -89, -100, -89);
    ctx.lineTo(16, -89); ctx.quadraticCurveTo(24, -89, 28, -84);
    ctx.lineTo(80, -47); ctx.lineTo(108, -38); ctx.quadraticCurveTo(113, -36, 113, -30); ctx.lineTo(113, -14); ctx.closePath();
  }
  function drawEspace(x, y, s, o = {}) {
    const t = G.t, spin = o.spin || 0;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // ombre
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 1, 118, 6, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(0, o.bob || 0);
    // passagers derrière les vitres (dessinés d'abord, la carrosserie est par-dessus sauf les vitres)
    // carrosserie
    bodyPath(); ctx.fillStyle = ESPACE; ctx.fill();
    // vitres
    const glass = (pts) => { ctx.beginPath(); pts.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); };
    const wins = [
      [[-104, -82], [-58, -82], [-58, -56], [-104, -56]],
      [[-53, -82], [-4, -82], [-4, -56], [-53, -56]],
      [[1, -82], [22, -82], [58, -56], [1, -56]],
    ];
    wins.forEach(w => { glass(w); ctx.fillStyle = '#a8d4dc'; ctx.fill(); });
    // occupants : Ben au volant, Adeline à côté (visibles à travers les vitres)
    if (o.inside) {
      ctx.save(); ctx.beginPath(); [wins[1], wins[2]].forEach(w => w.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.clip();
      Chars.drawWife(ctx, -22, -44, 0.42, t, false, false, false, false);
      Chars.drawBen(ctx, 26, -20, 0.62, 1, { arms: 'club', club: 1.4, mood: o.mood || 'happy', t });
      ctx.restore();
    }
    // reflets
    wins.forEach(w => { ctx.save(); glass(w); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(w[0][0] + 8, -58); ctx.lineTo(w[0][0] + 22, -84); ctx.stroke(); ctx.restore(); glass(w); ctx.strokeStyle = OUTL; ctx.lineWidth = 2; ctx.stroke(); });
    // pare-brise vu par la tranche
    ctx.strokeStyle = '#a8d4dc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(29, -84); ctx.lineTo(78, -49); ctx.stroke();
    // bas de caisse gris (typique de l'Espace I) + pare-chocs
    ctx.save(); bodyPath(); ctx.clip();
    ctx.fillStyle = '#4b5356'; ctx.fillRect(-115, -32, 232, 20);
    ctx.fillStyle = ESPACE_L; ctx.fillRect(-115, -50, 232, 3);
    ctx.restore();
    ctx.fillStyle = '#2b2f31'; ctx.fillRect(-114, -24, 10, 11); ctx.fillRect(106, -24, 10, 11);
    // lignes de portes, poignées, rétroviseur
    ctx.save(); bodyPath(); ctx.clip();
    ctx.strokeStyle = OUTL; ctx.lineWidth = 1.5;
    ctx.beginPath(); [-56, -2, 62].forEach(dx => { ctx.moveTo(dx, -84); ctx.lineTo(dx, -16); }); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#9aa'; ctx.fillRect(-10, -50, 8, 2.5); ctx.fillRect(52, -50, 8, 2.5);
    ctx.fillStyle = OUTL; ctx.beginPath(); ctx.roundRect(52, -62, 9, 6, 2); ctx.fill();
    // phare rectangulaire + clignotant, feu arrière vertical
    ctx.fillStyle = '#fff6c8'; ctx.strokeStyle = OUTL; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(104, -37, 9, 7, 1.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f39c12'; ctx.fillRect(108, -29, 5, 4);
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.roundRect(-113, -66, 5, 30, 1.5); ctx.fill();
    // contour
    bodyPath(); ctx.strokeStyle = OUTL; ctx.lineWidth = 2.5; ctx.stroke();
    // logo losange
    ctx.save(); ctx.translate(110, -26); ctx.rotate(Math.PI / 4); ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.2; ctx.strokeRect(-2, -2, 4, 4); ctx.restore();
    ctx.restore();
    // roues (ne rebondissent pas)
    [[-72, -15], [72, -15]].forEach(([wx, wy]) => {
      ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(wx, wy, 16, 0, 7); ctx.fill();
      ctx.fillStyle = '#9da3a6'; ctx.beginPath(); ctx.arc(wx, wy, 8, 0, 7); ctx.fill();
      ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) { const a = spin + k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * 7, wy + Math.sin(a) * 7); ctx.stroke(); }
    });
    ctx.restore();
  }

  // Tesla rouge de Gillou (berline basse et lisse, toit vitré noir), tournée vers la droite, ~200 px de long
  function teslaPath() {
    ctx.beginPath();
    ctx.moveTo(-100, -14); ctx.lineTo(-101, -36); ctx.quadraticCurveTo(-100, -48, -88, -50);
    ctx.quadraticCurveTo(-50, -74, -8, -72); ctx.quadraticCurveTo(28, -70, 50, -50);
    ctx.quadraticCurveTo(92, -44, 100, -34); ctx.quadraticCurveTo(105, -26, 102, -14); ctx.closePath();
  }
  function drawTesla(x, y, o = {}) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 1, 106, 5, 0, 0, 7); ctx.fill();
    teslaPath(); const g = ctx.createLinearGradient(0, -72, 0, -12); g.addColorStop(0, '#ff3b3b'); g.addColorStop(1, '#b30d14');
    ctx.fillStyle = g; ctx.fill();
    // vitres teintées et toit en verre
    ctx.beginPath(); ctx.moveTo(-82, -50); ctx.quadraticCurveTo(-48, -70, -8, -69); ctx.quadraticCurveTo(26, -67, 46, -50); ctx.closePath();
    ctx.fillStyle = '#1f2a33'; ctx.fill();
    // Gillou au volant (silhouette) qui fait coucou
    ctx.fillStyle = '#3c4954'; ctx.beginPath(); ctx.arc(14, -58, 7, 0, 7); ctx.fill(); ctx.fillRect(7, -52, 14, 6);
    if (o.wave) { ctx.strokeStyle = '#3c4954'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(22, -52); ctx.lineTo(30 + Math.sin(G.t * 12) * 3, -64); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-40, -56); ctx.lineTo(-30, -66); ctx.stroke();
    ctx.strokeStyle = '#8c0a10'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-14, -68); ctx.lineTo(-14, -16); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-14, -50); ctx.lineTo(-14, -50); ctx.stroke();
    // poignées affleurantes, phares fins, feu arrière
    ctx.fillStyle = '#e8e8e8'; ctx.fillRect(-40, -44, 10, 2); ctx.fillRect(10, -44, 10, 2);
    ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.moveTo(90, -38); ctx.lineTo(100, -34); ctx.lineTo(89, -34); ctx.closePath(); ctx.fill();
    if (o.flash) { ctx.fillStyle = 'rgba(255,250,200,.6)'; ctx.beginPath(); ctx.moveTo(100, -36); ctx.lineTo(170, -56); ctx.lineTo(170, -10); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#7a0000'; ctx.fillRect(-101, -30, 5, 8);
    teslaPath(); ctx.strokeStyle = '#5a0a0e'; ctx.lineWidth = 2.5; ctx.stroke();
    // jantes aéro
    [[-62, -14], [62, -14]].forEach(([wx, wy]) => {
      ctx.fillStyle = '#151515'; ctx.beginPath(); ctx.arc(wx, wy, 15, 0, 7); ctx.fill();
      ctx.fillStyle = '#c4c9cc'; ctx.beginPath(); ctx.arc(wx, wy, 9, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7d8488'; ctx.lineWidth = 1.5; for (let k = 0; k < 5; k++) { const a = (o.spin || 0) + k * Math.PI * 0.4; ctx.beginPath(); ctx.arc(wx, wy, 6, a, a + 0.7); ctx.stroke(); }
    });
    ctx.restore();
  }
  function drawSmokePuff(x, y, r, col, a) { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  function drawCarScene() {
    const C = G.car, e = G.t - C.t0;
    const roadY = H - 92;
    // décor : ciel, collines, herbe, route
    drawSky(); drawClouds(e * 12); drawHills(e * 25);
    ctx.fillStyle = '#5cc04a'; ctx.fillRect(0, roadY - 34, W, H);
    ctx.fillStyle = '#6b6f73'; ctx.fillRect(0, roadY - 30, W, 52);
    ctx.fillStyle = '#7b8085'; ctx.fillRect(0, roadY - 30, W, 4);
    ctx.fillStyle = '#fff';
    for (let i = -1; i < W / 60 + 1; i++) ctx.fillRect(i * 60 + 10, roadY - 6, 30, 4);
    ctx.fillStyle = '#52b542'; ctx.fillRect(0, roadY + 22, W, H);
    // panneau directionnel vers le golf suivant
    const nx = HOLES[C.next], dest = nx.name.split(' · ')[0];
    const px = W - 120, py = roadY - 34;
    ctx.fillStyle = '#777'; ctx.fillRect(px - 2, py - 80, 5, 80);
    ctx.font = 'bold 14px "Baloo 2", sans-serif'; const tw = Math.max(110, ctx.measureText(dest).width + 44);
    ctx.fillStyle = '#7a4a2a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px - tw / 2, py - 112); ctx.lineTo(px + tw / 2, py - 112); ctx.lineTo(px + tw / 2 + 14, py - 96); ctx.lineTo(px + tw / 2, py - 80); ctx.lineTo(px - tw / 2, py - 80); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⛳ ' + dest, px + 4, py - 95); ctx.textBaseline = 'alphabetic';
    // la voiture
    const cx = carX(e), moving = e < CAR.stop;
    const hiccup = e > 2 && e < CAR.stop ? Math.abs(Math.sin((e - 2) * 14)) * -3 : 0;
    drawEspace(cx, roadY, 1, { spin: moving ? (cx / 16) : 0, bob: hiccup + (moving ? Math.sin(e * 20) * 0.6 : 0), inside: e < CAR.out, mood: e > 2 ? 'wow' : 'happy' });
    // hoquets : fumée noire au pot d'échappement
    if (e > 2) for (let i = 0; i < 6; i++) {
      const k = ((e - 2) * 1.2 + i / 6) % 1, born = e - 2 - k / 1.2;
      if (born < 0 || born > CAR.stop - 2 + 0.3) continue;
      drawSmokePuff(cx - 112 - k * 50, roadY - 16 - k * 20, 4 + k * 10, '#333', 0.7 * (1 - k));
    }
    // moteur cassé : fumée blanche qui sort du capot
    if (e > CAR.stop - 0.4) for (let i = 0; i < 9; i++) {
      const k = ((e * 0.7) + i / 9) % 1;
      drawSmokePuff(cx + 92 + Math.sin(k * 7 + i) * 8, roadY - 42 - k * 90, 6 + k * 16, '#eceff1', 0.85 * (1 - k) * Math.min(1, (e - CAR.stop + 0.4) * 2));
    }
    // la Tesla rouge de Gillou arrive à la rescousse, derrière Adeline
    if (e >= CAR.tesla) {
      const u = Math.min(1, (e - CAR.tesla) / (CAR.teslaStop - CAR.tesla)), k = 1 - Math.pow(1 - u, 2.4);
      const tx = -130 + (cx - 300 + 130) * k;
      drawTesla(tx, roadY, { spin: tx / 15, wave: u >= 1, flash: u >= 1 && Math.floor((e - CAR.teslaStop) * 4) % 2 === 0 && e < CAR.teslaStop + 1 });
    }
    // Ben et Adeline sortent, dépités
    if (e >= CAR.out) {
      const u = Math.min(1, (e - CAR.out) / 1.1), walk = u < 1;
      const bx = cx + 40 + u * 115, ax = cx - 40 - u * 130;
      // Adeline en pied (pantalon blanc + buste), tournée vers Ben
      const ay = roadY + 14 - (walk ? Math.abs(Math.sin(e * 9)) * 2 : 0);
      [[-6, walk ? Math.sin(e * 9) * 0.3 : 0], [6, walk ? -Math.sin(e * 9) * 0.3 : 0]].forEach(([lx, a]) => {
        ctx.save(); ctx.translate(ax + lx, ay - 38); ctx.rotate(a);
        ctx.fillStyle = '#f4f1e8'; ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.roundRect(-5, 0, 10, 34, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c9a55c'; ctx.beginPath(); ctx.ellipse(3, 36, 7, 3.5, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.restore();
      });
      const saved = e >= CAR.teslaStop;
      Chars.drawWife(ctx, ax, ay - 46, 0.8, G.t, saved, false, false, e > CAR.ben && !saved);
      const pose = e < CAR.ben ? { arms: 'club', club: 0.2, mood: 'wow', t: G.t } : saved ? { arms: 'up', mood: 'happy', t: G.t } : { arms: 'head', mood: 'sad', t: G.t };
      Chars.drawBen(ctx, bx, roadY + 14 - (walk ? Math.abs(Math.sin(e * 9)) * 3 : 0), 0.98, -1, pose);
      if (e >= CAR.ben && e < CAR.wife) Chars.bubble(ctx, bx, roadY - 125, LINES.carBen, { font: 'bold 22px "Baloo 2", sans-serif', maxW: 300, alpha: Math.min(1, (e - CAR.ben) * 6) });
      if (e >= CAR.ben2 && e < CAR.teslaStop) Chars.bubble(ctx, bx, roadY - 125, LINES.carBen2, { font: 'bold 22px "Baloo 2", sans-serif', maxW: 300, alpha: Math.min(1, (e - CAR.ben2) * 6) });
      if (e >= CAR.wife && e < CAR.ben2) Chars.bubble(ctx, ax + 10, roadY - 108, LINES.carWife, { font: 'bold 22px "Baloo 2", sans-serif', maxW: 280, color: '#ffe8f0', alpha: Math.min(1, (e - CAR.wife) * 6) });
    }
    // carton final
    if (e >= CAR.card) {
      const a = Math.min(1, (e - CAR.card) / 0.6) * Math.min(1, (CAR.end - e) / 0.4);
      ctx.fillStyle = `rgba(12,20,24,${0.92 * a})`; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '30px "Luckiest Guy", sans-serif';
      ctx.fillText(LINES.carCard[0], W / 2, H / 2 - 24);
      ctx.fillStyle = '#f2c230'; ctx.font = '26px "Luckiest Guy", sans-serif';
      ctx.fillText(LINES.carCard[1], W / 2, H / 2 + 22);
      ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
    }
  }

  // ---------- Scène : break fruits de mer et champagne entre deux trous ----------
  const MEAL = { wife: 0.6, ben: 4.6, cheers: 8.2, out: 9.7, end: 10.5 };
  function startMeal(next) {
    G.state = 'meal'; G.meal = { t0: G.t, next };
    setLastScene('repas');
    $('screen-card').classList.add('hidden');
    G.speech = {}; G.shout = null; G.particles = [];
    $('hud').classList.add('hidden');
  }
  function stepMeal() {
    const M = G.meal;
    if (G.t - M.t0 >= MEAL.end) { G.meal = null; startHole(M.next); }
  }
  function drawFlute(x, y, k, fill = 0.75, tilt = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(k, k);
    // pied + jambe
    ctx.strokeStyle = 'rgba(80,90,100,.8)'; ctx.lineWidth = 1.5; ctx.fillStyle = 'rgba(230,245,255,.55)';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 2.5, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
    // coupe + champagne
    const cup = () => { ctx.beginPath(); ctx.moveTo(-6, -60); ctx.quadraticCurveTo(-6, -26, 0, -22); ctx.quadraticCurveTo(6, -26, 6, -60); ctx.closePath(); };
    cup(); ctx.fill();
    ctx.save(); cup(); ctx.clip();
    ctx.fillStyle = '#f5d76e'; ctx.fillRect(-7, -60 + 38 * (1 - fill), 14, 40);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 5; i++) { const u = ((G.t * 0.8 + i / 5) % 1); ctx.beginPath(); ctx.arc(-2 + (i % 3) * 2, -26 - u * 28, 0.9, 0, 7); ctx.fill(); }
    ctx.restore();
    cup(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-3.5, -56); ctx.lineTo(-3.5, -34); ctx.stroke();
    ctx.restore();
  }
  function drawSeafood(cx, cy, k) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
    // pied du plateau
    ctx.fillStyle = '#b9c2c9'; ctx.strokeStyle = '#6d7780'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-8, -34); ctx.lineTo(8, -34); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 6, 0, 0, 7); ctx.fill(); ctx.stroke();
    // grand plat argenté + glace pilée
    ctx.beginPath(); ctx.ellipse(0, -36, 132, 22, 0, 0, 7); ctx.fillStyle = '#d6dde2'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2fbff'; ctx.beginPath(); ctx.ellipse(0, -44, 118, 18, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(190,225,240,.8)';
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 20 + (i * 37 % 90); ctx.beginPath(); ctx.arc(Math.cos(a) * r, -44 + Math.sin(a) * r * 0.14, 3, 0, 7); ctx.fill(); }
    // algues
    ctx.fillStyle = '#3f8f4a';
    [-80, -20, 50, 95].forEach(x => { ctx.beginPath(); ctx.ellipse(x, -48, 16, 5, 0.2, 0, 7); ctx.fill(); });
    // homard au centre
    ctx.save(); ctx.translate(0, -66);
    ctx.fillStyle = '#d9412b'; ctx.strokeStyle = '#7a1f10'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-30 + i * 11, 0, 9, 11 - i * 0.6, 0, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-40, -2); ctx.lineTo(-58, -10); ctx.lineTo(-56, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(28, -2, 14, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
    // pinces
    [[1, -1], [1, 1]].forEach(([d, sgn]) => {
      ctx.beginPath(); ctx.moveTo(36, -4 * sgn); ctx.quadraticCurveTo(52, -18 * sgn, 64, -16 * sgn); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(68, -16 * sgn, 10, 6, 0.3 * sgn, 0, 7); ctx.fill(); ctx.stroke();
    });
    ctx.strokeStyle = '#7a1f10'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(40, -6); ctx.quadraticCurveTo(70, -40, 96, -36); ctx.moveTo(40, -2); ctx.quadraticCurveTo(76, -30, 100, -22); ctx.stroke();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(34, -7, 1.6, 0, 7); ctx.fill();
    ctx.restore();
    // huîtres ouvertes
    [[-100, -42], [-72, -36], [-104, -54], [76, -38], [104, -46], [88, -56]].forEach(([x, y]) => {
      ctx.fillStyle = '#8a8f87'; ctx.strokeStyle = '#4b4f48'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(x, y, 13, 8, 0.2, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e9e6d4'; ctx.beginPath(); ctx.ellipse(x, y - 1, 9, 5, 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#c9c2a2'; ctx.beginPath(); ctx.ellipse(x + 1, y - 1, 5, 3, 0.2, 0, 7); ctx.fill();
    });
    // crevettes roses
    [[-46, -42], [-34, -50], [40, -44], [54, -50]].forEach(([x, y], i) => {
      ctx.strokeStyle = '#f08a6a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y, 7, Math.PI * 0.1 + i, Math.PI * 1.4 + i); ctx.stroke();
    });
    // citrons
    [[-58, -60], [64, -62]].forEach(([x, y]) => {
      ctx.fillStyle = '#f7e04a'; ctx.strokeStyle = '#b39b13'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, 8, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fff6b0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 5); ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 5); ctx.moveTo(x, y); ctx.lineTo(x, y - 7); ctx.stroke();
    });
    ctx.restore();
  }
  function drawMealScene() {
    const M = G.meal, e = G.t - M.t0;
    const tableY = H - 92;
    // terrasse du club-house : ciel, mer au loin, fairway, rambarde
    const g = ctx.createLinearGradient(0, 0, 0, tableY); g.addColorStop(0, '#7cc8f2'); g.addColorStop(1, '#d8f0fb');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // collines boisées, puis le fairway et le green avec son drapeau
    ctx.fillStyle = '#9fd08a'; ctx.beginPath(); ctx.moveTo(0, tableY - 110);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, tableY - 118 - Math.sin(x / 90) * 14); ctx.lineTo(W, tableY); ctx.lineTo(0, tableY); ctx.fill();
    ctx.fillStyle = '#2e7d32'; [0.08, 0.16, 0.6, 0.68, 0.95].forEach(f => { ctx.beginPath(); ctx.arc(W * f, tableY - 112, 18, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#7fcf5e'; ctx.fillRect(0, tableY - 98, W, 120);
    ctx.fillStyle = '#efd99a'; ctx.beginPath(); ctx.ellipse(W * 0.66, tableY - 78, 34, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6cbf4c'; ctx.beginPath(); ctx.ellipse(W * 0.82, tableY - 70, 70, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#eee'; ctx.fillRect(W * 0.84, tableY - 110, 2, 40); ctx.fillStyle = '#e2453c'; ctx.beginPath(); ctx.moveTo(W * 0.84 + 2, tableY - 110); ctx.lineTo(W * 0.84 + 18, tableY - 104); ctx.lineTo(W * 0.84 + 2, tableY - 98); ctx.fill();
    // rambarde en bois
    ctx.fillStyle = '#a86b3c'; ctx.fillRect(0, tableY - 64, W, 8);
    for (let x = 10; x < W; x += 34) ctx.fillRect(x, tableY - 58, 6, 60);
    // parasol rayé en haut
    ctx.save(); ctx.beginPath(); ctx.moveTo(W * 0.5, -40);
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); ctx.lineTo(W * 0.5 - Math.cos(a) * W * 0.62, 34 + Math.sin(i * Math.PI) * 0); }
    ctx.closePath(); ctx.clip();
    for (let i = -10; i < 10; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#2f7fc1'; ctx.beginPath(); ctx.moveTo(W * 0.5, -40); ctx.lineTo(W * 0.5 + i * 90, 40); ctx.lineTo(W * 0.5 + (i + 1) * 90, 40); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    // Ben à gauche (tourné vers Adeline), Adeline à droite (retournée vers Ben)
    const benTalk = e >= MEAL.ben && e < MEAL.cheers;
    Chars.drawBen(ctx, W * 0.22, tableY + 66, 2.15, 1, { arms: benTalk ? 'thumb' : 'club', club: 0.2, mood: 'happy', t: G.t });
    ctx.save(); ctx.translate(W * 0.78, tableY + 14); ctx.scale(-1, 1);
    Chars.drawWife(ctx, 0, 0, 2.3, G.t, e >= MEAL.cheers, false, false, false);
    ctx.restore();
    // flûte dans la main levée d'Adeline (bras levé du dessin, en miroir)
    // table nappée
    ctx.fillStyle = '#fbfbf7'; ctx.strokeStyle = '#c9c9c0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-10, tableY); ctx.quadraticCurveTo(W / 2, tableY - 16, W + 10, tableY); ctx.lineTo(W + 10, H + 10); ctx.lineTo(-10, H + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.06)'; ctx.lineWidth = 2; for (let x = 40; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, tableY + 10); ctx.lineTo(x - 10, H); ctx.stroke(); }
    // le plateau, la flûte de Ben (il trinque à la fin)
    drawSeafood(W / 2, tableY + 18, Math.min(1.35, W / 640));
    const clink = e >= MEAL.cheers ? Math.min(1, (e - MEAL.cheers) / 0.5) : 0;
    drawFlute(W * 0.3 + clink * 18, tableY + 30 - clink * 40, 1.25, 0.75, clink * 0.25);
    drawFlute(W * 0.7 - clink * 18, tableY + 30 - clink * 40, 1.25, 0.7, -clink * 0.25);
    if (clink >= 1 && e < MEAL.cheers + 1.2) {
      ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      const sx = W * 0.5, sy = tableY - 80;
      [[-1, -1], [0, -1.3], [1, -1], [1.2, 0.2]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(sx + dx * 12, sy + dy * 12); ctx.lineTo(sx + dx * 22, sy + dy * 22); ctx.stroke(); });
    }
    // dialogue
    if (e >= MEAL.wife && e < MEAL.ben) Chars.bubble(ctx, W * 0.72, tableY - 200, LINES.mealWife, { font: 'bold 22px "Baloo 2", sans-serif', maxW: 340, color: '#ffe8f0', alpha: Math.min(1, (e - MEAL.wife) * 6) });
    if (e >= MEAL.ben && e < MEAL.cheers + 0.6) Chars.bubble(ctx, W * 0.26, tableY - 215, LINES.mealBen, { font: 'bold 22px "Baloo 2", sans-serif', maxW: 300, alpha: Math.min(1, (e - MEAL.ben) * 6) });
    // Adeline ravie : petits cœurs qui s'envolent
    if (e >= MEAL.cheers) for (let i = 0; i < 7; i++) {
      const u = ((e - MEAL.cheers) * 0.6 + i / 7) % 1, born = e - MEAL.cheers - u / 0.6;
      if (born < 0) continue;
      const x = W * 0.78 + Math.sin(u * 6 + i) * 30 + (i - 3) * 10, y = tableY - 190 - u * 120;
      ctx.save(); ctx.globalAlpha = 1 - u; ctx.translate(x, y); ctx.scale(0.8 + u, 0.8 + u);
      ctx.fillStyle = '#e2453c'; ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-12, -4, -6, -14, 0, -6); ctx.bezierCurveTo(6, -14, 12, -4, 0, 6); ctx.fill();
      ctx.restore();
    }
    // fondu de sortie
    if (e >= MEAL.out) { ctx.fillStyle = `rgba(12,20,24,${Math.min(1, (e - MEAL.out) / 0.8)})`; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- Rendu ----------
  const toSX = x => (x - G.cam.x) * PPM;
  const baseY = () => H - 70;
  const toSY = y => baseY() - (y - G.cam.y) * PPM;

  // Ciel différent par trou : matin, après-midi, coucher de soleil (et grand bleu alpin pour le bonus)
  const SKIES = {
    morning: { stops: ['#8ccaf0', '#cfe8f6', '#ffe2c2'], sun: [0.16, 118, 26, '#fff1b0'], cloud: 'rgba(255,248,240,.92)', tint: 'rgba(255,214,170,.07)' },
    afternoon: { stops: ['#6ec3f4', '#a5dbf8', '#d9f2ff'], sun: [-120, 70, 28, '#ffe680'], cloud: 'rgba(255,255,255,.92)', tint: null },
    sunset: { stops: ['#4b5aa6', '#d9707a', '#ffb862'], sun: [-170, 205, 46, '#ff9a3c'], cloud: 'rgba(255,205,190,.9)', tint: 'rgba(255,120,50,.13)' },
    alps: { stops: ['#2f86df', '#8fc8f4', '#e4f4ff'], sun: [0.8, 62, 26, '#fff3a0'], cloud: 'rgba(255,255,255,.95)', tint: null },
  };
  const curSky = () => SKIES[(G.course && G.course.sky) || 'afternoon'];
  function drawSky() {
    const sk = curSky();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    sk.stops.forEach((c, i) => g.addColorStop(i / (sk.stops.length - 1), c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // soleil
    const [sxr, sy, sr, scol] = sk.sun;
    const sx = sxr < 0 ? W + sxr : sxr <= 1 ? W * sxr : sxr;
    ctx.fillStyle = scol; ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(sx, sy, sr * 1.6, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.fill();
  }
  function drawSkyTint() { const t = curSky().tint; if (t) { ctx.fillStyle = t; ctx.fillRect(0, 0, W, H); } }
  function drawClouds(off) {
    ctx.fillStyle = curSky().cloud;
    for (let i = 0; i < 6; i++) {
      const x = ((i * 260 - off * 0.08 + G.t * 6) % (W + 300) + W + 300) % (W + 300) - 150;
      const y = 50 + (i % 3) * 32;
      [[0, 0, 22], [22, -8, 26], [46, 0, 20], [24, 6, 20]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); });
    }
  }
  function drawEiffel(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(90,110,140,.55)';
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(-10, -40, -5, -110); ctx.lineTo(-2, -150); ctx.lineTo(2, -150); ctx.lineTo(5, -110); ctx.quadraticCurveTo(10, -40, 30, 0); ctx.lineTo(18, 0); ctx.quadraticCurveTo(0, -30, -18, 0); ctx.closePath(); ctx.fill();
    ctx.fillRect(-14, -58, 28, 4); ctx.fillRect(-8, -100, 16, 3);
    ctx.restore();
  }
  function drawAlps(off, hz) {
    const peaks = [[0.1, 150], [0.3, 200], [0.52, 170], [0.75, 215], [0.95, 160]];
    const span = W + 500;
    peaks.forEach(([p, h], i) => {
      const x = ((p * span - off * 0.1) % span + span) % span - 200, base = hz - 35, top = base - h, w = h * 0.9;
      ctx.fillStyle = i % 2 ? '#8193b0' : '#9aaac4';
      ctx.beginPath(); ctx.moveTo(x - w, base); ctx.lineTo(x, top); ctx.lineTo(x + w, base); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(x - w * 0.3, top + h * 0.3); ctx.lineTo(x, top); ctx.lineTo(x + w * 0.3, top + h * 0.3);
      ctx.lineTo(x + w * 0.12, top + h * 0.24); ctx.lineTo(x, top + h * 0.32); ctx.lineTo(x - w * 0.14, top + h * 0.25); ctx.closePath(); ctx.fill();
    });
  }
  function drawHills(off) {
    const hz = baseY() - 40 + (G.cam.y) * PPM * 0.15;
    ctx.fillStyle = '#9fd38a';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, hz - 40 - Math.sin((x + off * 0.2) / 140) * 22 - Math.sin((x + off * 0.2) / 53) * 8);
    ctx.lineTo(W, H); ctx.fill();
    if (G.course && G.course.sky === 'alps') drawAlps(off, hz);
    else {
      // la tour Eiffel est posée sur la colline du fond (et non plus à hauteur fixe)
      const ex = ((W * 0.75 - off * 0.2) % (W + 400) + W + 400) % (W + 400) - 100;
      const hillY = x => hz - 40 - Math.sin((x + off * 0.2) / 140) * 22 - Math.sin((x + off * 0.2) / 53) * 8;
      drawEiffel(ex, Math.max(hillY(ex - 12), hillY(ex), hillY(ex + 12)) + 4, 0.55);
    }
    ctx.fillStyle = '#7fc06a';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, hz - Math.sin((x + off * 0.4) / 90) * 16);
    ctx.lineTo(W, H); ctx.fill();
  }

  const SURF_COL = { fairway: ['#5cc04a', '#52b542'], tee: ['#5cc04a', '#52b542'], rough: ['#3f9a35', '#3a9131'], green: ['#8ee06b', '#86d963'], bunker: ['#f0dc9c', '#f0dc9c'], water: ['#3a9131', '#3a9131'], ob: ['#3a8a30', '#3a8a30'] };

  function drawCourseSide() {
    const c = G.course;
    const x0 = G.cam.x - 2, x1 = G.cam.x + W / PPM + 2;
    const step = 1;
    // sol
    for (let x = Math.floor(x0); x < x1; x += step) {
      const sA = toSX(x), sB = toSX(x + step) + 0.6;
      const yA = toSY(terrainH(x)), yB = toSY(terrainH(x + step));
      const surf = surfaceAt(x + 0.5);
      const cols = SURF_COL[surf] || SURF_COL.fairway;
      ctx.fillStyle = cols[Math.floor(x / 10) & 1];
      ctx.beginPath(); ctx.moveTo(sA, yA); ctx.lineTo(sB, yB); ctx.lineTo(sB, yB + 14); ctx.lineTo(sA, yA + 14); ctx.fill();
      ctx.fillStyle = '#8b5a2b';
      ctx.beginPath(); ctx.moveTo(sA, yA + 13); ctx.lineTo(sB, yB + 13); ctx.lineTo(sB, H); ctx.lineTo(sA, H); ctx.fill();
    }
    // strates de terre
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 3;
    for (let k = 1; k < 4; k++) {
      ctx.beginPath();
      for (let x = Math.floor(x0); x < x1; x += 2) { const sx = toSX(x), sy = toSY(terrainH(x)) + 13 + k * 22 + Math.sin(x / 9 + k) * 3; x === Math.floor(x0) ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy); }
      ctx.stroke();
    }
    // eau
    c.water.forEach(w => {
      if (w.to < x0 || w.from > x1) return;
      const ly = toSY(w.level);
      ctx.fillStyle = 'rgba(52,152,219,.9)';
      ctx.beginPath(); ctx.moveTo(toSX(w.from), ly);
      for (let x = w.from; x <= w.to; x += 1) { const gy = terrainH(x); ctx.lineTo(toSX(x), gy < w.level ? toSY(gy) : ly); }
      ctx.lineTo(toSX(w.to), ly); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const wx = w.from + 4 + ((i * 11 + G.t * 3) % (w.to - w.from - 8));
        ctx.beginPath(); ctx.moveTo(toSX(wx), ly + 4); ctx.quadraticCurveTo(toSX(wx + 1.5), ly + 1, toSX(wx + 3), ly + 4); ctx.stroke();
      }
      // canard de service
      const dp = duckPos(w);
      drawDuck(toSX(dp.x), ly + dp.dive * 12, dp.ball, dp.dir);
    });
    // départ
    [-1.5, 1.5].forEach(dx => { ctx.fillStyle = '#e2453c'; ctx.beginPath(); ctx.arc(toSX(dx), toSY(terrainH(dx)) - 3, 3.5, 0, 7); ctx.fill(); });
    // piquets hors-limites
    [c.ob, -45].forEach(x => {
      for (let k = 0; k < 2; k++) {
        const px = x + k * 4 * (x > 0 ? 1 : -1);
        const sx = toSX(px), sy = toSY(terrainH(px));
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
        ctx.fillRect(sx - 2.5, sy - 26, 5, 26); ctx.strokeRect(sx - 2.5, sy - 26, 5, 26);
      }
      const sx = toSX(x), sy = toSY(terrainH(x));
      ctx.fillStyle = '#fff'; ctx.font = 'bold 11px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('HORS LIMITES', sx + (x > 0 ? 8 : -8), sy - 32);
    });
    // drapeau
    const fx = toSX(c.flag), fy = toSY(terrainH(c.flag));
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.ellipse(fx, fy + 1, 5, 2, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 46); ctx.stroke();
    ctx.fillStyle = '#e2453c'; ctx.beginPath(); ctx.moveTo(fx, fy - 46);
    const wv = Math.sin(G.t * 6) * 3, dir = G.wind >= 0 ? 1 : -1;
    ctx.quadraticCurveTo(fx + dir * 11, fy - 44 + wv, fx + dir * 22, fy - 40); ctx.lineTo(fx, fy - 32); ctx.closePath(); ctx.fill();
    // arbres
    c.trees.forEach(tr => {
      if (tr.x + tr.r < x0 || tr.x - tr.r > x1) return;
      if (tr.sapin) drawPine(toSX(tr.x), toSY(terrainH(tr.x)), tr.h * PPM, tr.r * PPM);
      else drawTree(toSX(tr.x), toSY(terrainH(tr.x)), tr.h * PPM, tr.r * PPM);
    });
    if (G.sq) drawSquirrel();
  }
  function drawDuck(x, y, withBall, dir = 1) {
    ctx.save(); ctx.translate(x, y + Math.sin(G.t * 3) * 1.2); ctx.scale(dir < 0 ? -1.3 : 1.3, 1.3);
    if (withBall) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(15.5, -10, 3.2, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(0, -4, 8, 5, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(6, -11, 4, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.moveTo(9, -11); ctx.lineTo(14, -10); ctx.lineTo(9, -9); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(7, -12, 0.9, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawPine(x, gy, h, r) {
    ctx.fillStyle = '#6b4226'; ctx.fillRect(x - r * 0.1, gy - h * 0.35, r * 0.2, h * 0.35);
    ctx.strokeStyle = '#1b4d1e'; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) {
      const yb = gy - h * (0.25 + k * 0.28), w = r * (1.25 - k * 0.3), ht = h * 0.45;
      ctx.fillStyle = '#2f6e3a'; ctx.beginPath(); ctx.moveTo(x - w, yb); ctx.lineTo(x, yb - ht); ctx.lineTo(x + w, yb); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  function drawSquirrel() {
    const sq = G.sq, tr = sq.tr, e = G.t - sq.t0;
    const fade = sq.gone ? Math.max(0, 1 - (G.t - sq.gone) / 0.4) : 1;
    const pop = Math.min(1, e * 5);
    const x = toSX(tr.x + sq.side * tr.r * 0.4) + sq.side * 10, y = toSY(terrainH(tr.x) + tr.h + tr.r * 0.15) + 6;
    ctx.save(); ctx.globalAlpha = fade; ctx.translate(x, y); ctx.scale(-sq.side * pop * 1.4, pop * 1.4);
    // queue en panache
    const wag = Math.sin(G.t * 8) * 0.15;
    ctx.save(); ctx.rotate(wag);
    ctx.fillStyle = '#b5652a'; ctx.strokeStyle = '#5a2e12'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(4, 2); ctx.quadraticCurveTo(22, 4, 20, -14); ctx.quadraticCurveTo(18, -26, 8, -22); ctx.quadraticCurveTo(16, -12, 2, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    // corps + tête
    ctx.fillStyle = '#c87533'; ctx.strokeStyle = '#5a2e12';
    ctx.beginPath(); ctx.ellipse(0, -4, 7, 9, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-3, -15, 6, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, -20); ctx.lineTo(1, -25); ctx.lineTo(3, -19); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f3d9b5'; ctx.beginPath(); ctx.ellipse(-2, -3, 3.5, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-6, -16, 1.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(-9, -14, 1, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawTree(x, gy, h, r) {
    ctx.fillStyle = '#6b4226'; ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - r * 0.14, gy); ctx.lineTo(x - r * 0.08, gy - h); ctx.lineTo(x + r * 0.08, gy - h); ctx.lineTo(x + r * 0.14, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
    const cy = gy - h;
    const blobs = [[0, 0, 1], [-0.55, 0.25, 0.65], [0.55, 0.25, 0.65], [-0.3, -0.45, 0.6], [0.35, -0.4, 0.6]];
    ctx.fillStyle = '#2e7d32'; ctx.strokeStyle = '#1b4d1e'; ctx.lineWidth = 2.5;
    blobs.forEach(([dx, dy, k]) => { ctx.beginPath(); ctx.arc(x + dx * r, cy + dy * r, r * k, 0, 7); ctx.stroke(); });
    blobs.forEach(([dx, dy, k]) => { ctx.beginPath(); ctx.arc(x + dx * r, cy + dy * r, r * k, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#43a047';
    ctx.beginPath(); ctx.arc(x - r * 0.25, cy - r * 0.3, r * 0.35, 0, 7); ctx.fill();
  }

  function benScreenPos() {
    const bx = G.ball.x;
    const at = ['flight', 'splash', 'ob', 'video', 'duck', 'squirrel', 'rest-sq'].includes(G.state) ? G.lastShot : bx;
    const x = at - 1.6 * G.facing;
    return { x: toSX(x), y: toSY(terrainH(x)) };
  }

  function drawApproach(dt) {
    drawSky(); drawClouds(G.cam.x * PPM); drawHills(G.cam.x * PPM);
    drawCourseSide();
    // trajectoire
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    G.trail.forEach(([x, y], i) => { if (i % 2) return; ctx.beginPath(); ctx.arc(toSX(x), toSY(y), 1.6, 0, 7); ctx.fill(); });
    // Ben
    const bp = benScreenPos();
    let pose = benPoseNow();
    if (G.state === 'swing') {
      const u = Math.min(1, G.swingT / 0.28);
      const from = G.benPose.club ?? -2.4;
      pose = { arms: 'club', mood: 'wow', club: from + (2.7 - from) * (u * u), t: G.t };
    } else if (G.state === 'flight') pose = { arms: 'club', mood: 'wow', club: 2.7, t: G.t };
    if (G.state === 'elders' && G.eld) pose = eldersBenPose();
    Chars.drawBen(ctx, bp.x, bp.y, 0.78, G.state === 'elders' && G.eld ? G.eld.benFacing : G.facing, pose);
    if (G.state === 'elders' && G.eld) drawElders(bp);
    // balle
    if (G.state !== 'video' && G.state !== 'splash' && G.state !== 'duck') {
      const sx = toSX(G.ball.x), sy = toSY(G.ball.y);
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(sx, toSY(terrainH(G.ball.x)) + 1, 4, 1.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(sx, sy - 3, 3.6, 0, 7); ctx.fill(); ctx.stroke();
      // indicateur balle très haute
      if (sy < 8) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(sx, 4); ctx.lineTo(sx - 6, 14); ctx.lineTo(sx + 6, 14); ctx.fill(); }
    }
    // particules monde
    G.particles.forEach(p => {
      if (p.sx !== undefined) return;
      ctx.globalAlpha = Math.min(1, p.life * 1.5); ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(toSX(p.wx), toSY(p.wy), p.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    });
    // visée
    if (G.state === 'aim' && G.drag) {
      const a = aimFromDrag();
      if (a && a.power > 0.05) {
        const lie = LIE[G.lie] || LIE.fairway;
        const v = a.power * 50 * lie.power, vx = Math.cos(a.elev) * v * a.dir, vy = Math.sin(a.elev) * v;
        const col = a.power < 0.5 ? '#7CFC00' : a.power < 0.85 ? '#f2c230' : '#e2453c';
        ctx.fillStyle = col; ctx.strokeStyle = '#213'; ctx.lineWidth = 1;
        for (let t = 0.12; t < 1.0; t += 0.12) {
          const px = G.ball.x + vx * t, py = G.ball.y + vy * t - 0.5 * GRAV * t * t;
          ctx.beginPath(); ctx.arc(toSX(px), toSY(py) - 3, 3.2, 0, 7); ctx.fill(); ctx.stroke();
        }
        drawPowerBar(a.power);
        // repère du doigt
        ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(G.drag.sx, G.drag.sy); ctx.lineTo(G.drag.cx, G.drag.cy); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    if (G.state === 'aim' && !G.drag) drawHint('Glisse vers l\'arrière, relâche pour taper');
    // bulle de Ben
    // quand une carte est affichée (en bas au centre), la bulle de Ben passe en haut pour rester lisible
    drawBenSpeech(bp.x, G.state === 'result' ? Math.min(bp.y - 105, 190) : bp.y - 105);
    drawWindAndMap();
  }

  function drawPowerBar(p) {
    const x = 16, y = 90, h = 200, w = 16;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 8); ctx.fill();
    const g = ctx.createLinearGradient(0, y + h, 0, y); g.addColorStop(0, '#7CFC00'); g.addColorStop(0.6, '#f2c230'); g.addColorStop(1, '#e2453c');
    ctx.fillStyle = g; ctx.fillRect(x, y + h * (1 - p), w, h * p);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.round(p * 100) + '%', x + w / 2, y + h + 18);
  }
  function drawHint(text) {
    const a = 0.55 + 0.45 * Math.sin(G.t * 4);
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.font = 'bold 15px "Baloo 2", sans-serif'; const w = ctx.measureText(text).width + 24;
    ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 34, w, 26, 13); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, W / 2, H - 21);
    ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
  }

  function drawWindAndMap() {
    const c = G.course;
    // mini-carte
    const mw = Math.min(260, W * 0.3), mx = W / 2 - mw / 2, my = 50, x0 = -45, x1 = c.ob + 5;
    const mxOf = x => mx + (x - x0) / (x1 - x0) * mw;
    ctx.fillStyle = 'rgba(20,40,25,.55)'; ctx.beginPath(); ctx.roundRect(mx - 6, my - 6, mw + 12, 20, 8); ctx.fill();
    ctx.fillStyle = '#5cc04a'; ctx.fillRect(mx, my, mw, 8);
    c.zones.forEach(z => { ctx.fillStyle = SURF_COL[z.type][0]; ctx.fillRect(mxOf(z.from), my, mxOf(z.to) - mxOf(z.from), 8); });
    c.water.forEach(w => { ctx.fillStyle = '#3498db'; ctx.fillRect(mxOf(w.from), my, mxOf(w.to) - mxOf(w.from), 8); });
    ctx.fillStyle = '#e2453c'; ctx.fillRect(mxOf(c.flag) - 1, my - 5, 2.5, 13);
    const bx = G.putt ? c.flag : G.ball.x;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(mxOf(Math.max(x0, Math.min(x1, bx))), my + 4, 4, 0, 7); ctx.fill(); ctx.stroke();
    // vent
    const kmh = Math.round(Math.abs(G.wind) * 3.6);
    const wx = W - 70, wy = 84;
    ctx.fillStyle = 'rgba(20,40,25,.55)'; ctx.beginPath(); ctx.roundRect(wx - 54, wy - 18, 108, 38, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px "Baloo 2", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`Vent ${kmh} km/h`, wx, wy - 3);
    if (kmh > 0) {
      const d = G.wind > 0 ? 1 : -1, len = 14 + Math.min(26, kmh * 1.1);
      ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(wx - d * len / 2, wy + 9); ctx.lineTo(wx + d * len / 2, wy + 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(wx + d * len / 2, wy + 9); ctx.lineTo(wx + d * (len / 2 - 6), wy + 4); ctx.moveTo(wx + d * len / 2, wy + 9); ctx.lineTo(wx + d * (len / 2 - 6), wy + 14); ctx.stroke();
    }
  }

  function drawBenSpeech(x, y) {
    const s = G.speech.ben;
    if (s && G.t < s.until) {
      const pop = Math.min(1, (G.t - s.start) * 6);
      Chars.bubble(ctx, x, y, s.text, { maxW: 250, alpha: pop });
    }
  }
  function drawWifePanel() {
    const s = G.speech.wife;
    if (!s) return;
    const life = s.until - G.t;
    if (life < -0.4) return;
    const appear = Math.min(1, (G.t - s.start) * 4), leave = Math.min(1, Math.max(0, (life + 0.4) / 0.4));
    const k = Math.min(appear, leave);
    const ease = 1 - Math.pow(1 - k, 3);
    const x = -80 + ease * 140, y = H + 8;
    Chars.drawWife(ctx, x, y, 1.35, G.t, true, !!s.clap && life > 0, !!s.blush);
    // étiquette prénom
    ctx.font = 'bold 13px "Luckiest Guy", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e2453c'; ctx.beginPath(); ctx.roundRect(x - 34, H - 30, 68, 20, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText('ADELINE', x, H - 19); ctx.textBaseline = 'alphabetic';
    if (life > 0 && s.text) Chars.bubble(ctx, x + 90, y - 125, s.text, { maxW: 220, color: '#ffe8f0', alpha: appear, tail: 'down' });
  }

  // ---------- Rendu green ----------
  function drawGreen() {
    const c = G.course, gr = c.green, v = greenView();
    const S = (x, y) => [v.cx + x * v.k, v.cy + y * v.k];
    // fond : rough rayé
    ctx.fillStyle = '#3f9a35'; ctx.fillRect(0, 0, W, H);
    for (let i = -2; i < W / 40 + 2; i++) { ctx.fillStyle = i & 1 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.04)'; ctx.fillRect(i * 40, 0, 40, H); }
    // déco : arbres autour
    [[50, 120], [W - 50, 160], [60, H - 60], [W - 70, H - 140], [W * 0.3, 70], [W * 0.75, H - 30]].forEach(([x, y], i) => drawSapinTop(x, y, 24 + (i % 3) * 6));
    // avant-green
    const [cx, cy] = S(0, 0);
    ctx.fillStyle = '#6fcf55'; ctx.beginPath(); ctx.ellipse(cx, cy, (gr.rx + 1.1) * v.k, (gr.ry + 1.1) * v.k, 0, 0, 7); ctx.fill();
    // green rayé
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, gr.rx * v.k, gr.ry * v.k, 0, 0, 7); ctx.clip();
    for (let i = -20; i < 20; i++) { ctx.fillStyle = i & 1 ? '#97e675' : '#8bdc69'; ctx.fillRect(cx + i * 1.5 * v.k, cy - gr.ry * v.k, 1.5 * v.k + 1, gr.ry * 2 * v.k); }
    // flèches de pente
    const sl = Math.hypot(gr.slope.x, gr.slope.y);
    if (sl > 0.01) {
      const ux = gr.slope.x / sl, uy = gr.slope.y / sl;
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (let gx = -gr.rx; gx <= gr.rx; gx += 3.2) for (let gy = -gr.ry; gy <= gr.ry; gy += 3.2) {
        const ph = ((G.t * 0.6) % 1) * 0.8;
        const [ax, ay] = S(gx + ux * ph, gy + uy * ph);
        ctx.beginPath(); ctx.moveTo(ax - ux * 7 - uy * 6, ay - uy * 7 + ux * 6); ctx.lineTo(ax, ay); ctx.lineTo(ax - ux * 7 + uy * 6, ay - uy * 7 - ux * 6); ctx.stroke();
      }
    }
    ctx.restore();
    // bordure bois (mini-golf)
    ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(cx, cy, gr.rx * v.k + 4, gr.ry * v.k + 4, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#b07a43'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, gr.rx * v.k + 3, gr.ry * v.k + 3, 0, 0, 7); ctx.stroke();
    // obstacles
    gr.obstacles.forEach(o => {
      if (o.type === 'circle') {
        const [ox, oy] = S(o.x, o.y), r = o.r * v.k;
        if (o.deco === 'sapin') drawSapinTop(ox, oy, r);
        else drawDuckTop(ox, oy, r);
      } else {
        const [ox, oy] = S(o.x, o.y);
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(ox + 3, oy + 3, o.w * v.k, o.h * v.k);
        ctx.fillStyle = '#b07a43'; ctx.strokeStyle = '#5d3a1a'; ctx.lineWidth = 2;
        ctx.fillRect(ox, oy, o.w * v.k, o.h * v.k); ctx.strokeRect(ox, oy, o.w * v.k, o.h * v.k);
        ctx.strokeStyle = 'rgba(93,58,26,.5)'; ctx.lineWidth = 1;
        if (o.w > o.h) for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(ox, oy + o.h * v.k * k / 3); ctx.lineTo(ox + o.w * v.k, oy + o.h * v.k * k / 3); ctx.stroke(); }
        else for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(ox + o.w * v.k * k / 3, oy); ctx.lineTo(ox + o.w * v.k * k / 3, oy + o.h * v.k); ctx.stroke(); }
      }
    });
    // trou + drapeau
    const [hx, hy] = S(gr.hole.x, gr.hole.y), hr = Math.max(7, 0.2 * v.k);
    ctx.fillStyle = '#1b2a1b'; ctx.beginPath(); ctx.ellipse(hx, hy, hr, hr * 0.85, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    const p = G.putt;
    const near = p && Math.hypot(p.x - gr.hole.x, p.y - gr.hole.y) < 2.2 && G.state !== 'holed';
    if (!near && G.state !== 'holed') {
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 26, hy + 10); ctx.stroke();
      ctx.strokeStyle = '#eee'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy - 52); ctx.stroke();
      ctx.fillStyle = '#e2453c'; ctx.beginPath(); ctx.moveTo(hx, hy - 52); ctx.quadraticCurveTo(hx + 12, hy - 50 + Math.sin(G.t * 6) * 3, hx + 24, hy - 46); ctx.lineTo(hx, hy - 38); ctx.closePath(); ctx.fill();
    }
    // traînée
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    G.trail.forEach(([x, y]) => { const [sx, sy] = S(x, y); ctx.beginPath(); ctx.arc(sx, sy, 1.6, 0, 7); ctx.fill(); });
    // balle
    if (p) {
      const [bx, by] = S(p.x, p.y);
      const r = Math.max(5, 0.11 * v.k) * (G.state === 'holed' ? Math.max(0, 1 - (G.t - (p.sinkT ?? (p.sinkT = G.t))) * 2) : 1);
      if (r > 0.3) {
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(bx + 2, by + 3, r, r * 0.7, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.arc(bx + r * 0.3, by + r * 0.3, r * 0.5, 0, 7); ctx.fill();
      }
      // visée
      if (G.state === 'putt-aim' && G.drag) {
        const a = puttAim();
        if (a) {
          const len = 20 + a.power * 170;
          const col = a.power < 0.5 ? '#7CFC00' : a.power < 0.85 ? '#f2c230' : '#e2453c';
          ctx.fillStyle = col; ctx.strokeStyle = '#213'; ctx.lineWidth = 1;
          for (let d = 14; d < len; d += 13) { ctx.beginPath(); ctx.arc(bx + a.ux * d, by + a.uy * d, 3.4, 0, 7); ctx.fill(); ctx.stroke(); }
          drawPowerBar(a.power);
          ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(G.drag.sx, G.drag.sy); ctx.lineTo(G.drag.cx, G.drag.cy); ctx.stroke(); ctx.setLineDash([]);
        }
      }
      if (G.state === 'putt-aim' && !G.drag) drawHint('Glisse à l\'opposé du trou, relâche pour putter');
    }
    // Ben en entier, coin bas-droit
    const benX = W - 70, benY = H - 8;
    let pose = benPoseNow();
    if (G.state === 'putt-aim' || G.state === 'putt-roll' || G.state === 'putt-rest') {
      pose = { arms: 'club', club: G.drag && puttAim() ? 0.2 - puttAim().power * 1.2 : 0.2, mood: G.state === 'putt-roll' ? 'wow' : 'happy', t: G.t };
    }
    Chars.drawBen(ctx, benX, benY, 0.95, -1, pose);
    drawBenSpeech(benX - 40, benY - 130);
    // pente
    if (sl > 0.01) {
      ctx.fillStyle = 'rgba(20,40,25,.55)'; ctx.beginPath(); ctx.roundRect(W - 120, 64, 104, 24, 10); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(sl > 0.18 ? 'Pente marquée' : 'Légère pente', W - 68, 76); ctx.textBaseline = 'alphabetic';
    }
  }
  function drawSapinTop(x, y, r) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(x + 4, y + 5, r, 0, 7); ctx.fill();
    // arbre vu de dessus : feuillage rond en touffes
    ctx.fillStyle = '#2e7d32';
    [[0, 0, 1], [-0.45, -0.3, 0.6], [0.45, -0.25, 0.6], [0.4, 0.4, 0.55], [-0.4, 0.4, 0.55]].forEach(([dx, dy, k]) => { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, r * k, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#43a047'; ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.45, 0, 7); ctx.fill();
  }
  function star(x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i & 1 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  // canard vu de dessus, posé sur le green (obstacle rond)
  function drawDuckTop(x, y, r) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 4, r * 1.1, r * 0.8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#555'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x - r * 0.15, y, r * 1.05, r * 0.75, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y, r * 0.55, r * 0.45, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + r * 0.75, y - r * 0.05, r * 0.42, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.moveTo(x + r * 1.1, y - r * 0.18); ctx.lineTo(x + r * 1.5, y - r * 0.05); ctx.lineTo(x + r * 1.1, y + r * 0.08); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + r * 0.85, y - r * 0.25, r * 0.08, 0, 7); ctx.arc(x + r * 0.85, y + r * 0.15, r * 0.08, 0, 7); ctx.fill();
  }
  function drawGnome(x, y, r) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(x + 3, y + 4, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#3f86c6'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y + r * 0.2, r * 0.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#e2453c'; ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * 0.45, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * 0.12, 0, 7); ctx.fill();
  }

  // ---------- Titre / fin ----------
  function drawTitle() {
    G.course = G.course || HOLES[0];
    drawSky(); drawClouds(G.t * 20); drawHills(G.t * 20);
    ctx.fillStyle = '#5cc04a'; ctx.fillRect(0, H - 80, W, 80);
    ctx.fillStyle = '#52b542'; for (let i = 0; i < W; i += 80) ctx.fillRect(i, H - 80, 40, 80);
    drawTree(W * 0.05, H - 80, 60, 34);
    const bx = Math.min(W * 0.27, W * 0.5 - 140);
    Chars.drawWife(ctx, bx + 120, H - 4, 1.7, G.t, true);
    Chars.drawBen(ctx, bx, H - 40, 2.05, 1, { arms: 'thumb', mood: 'happy', t: G.t });
  }
  function drawEnd() {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6ec3f4'); g.addColorStop(1, '#d9f2ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#5cc04a'; ctx.fillRect(0, H - 40, W, 40);
    Chars.drawBen(ctx, 60, H - 30, 1.05, 1, { arms: 'up', mood: 'happy', t: G.t });
    Chars.drawWife(ctx, W - 55, H + 10, 1.0, G.t, true);
  }

  function drawScreenParticles() {
    G.particles.forEach(p => {
      if (p.sx === undefined) return;
      ctx.save(); ctx.translate(p.sx, p.sy); ctx.rotate(p.spin); ctx.globalAlpha = Math.min(1, p.life);
      ctx.fillStyle = p.col; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
    });
  }

  function drawShout() {
    const sh = G.shout;
    if (!sh || G.t > sh.until + 0.3 || G.state === 'video') return;
    const age = G.t - sh.start, out = Math.max(0, Math.min(1, (sh.until + 0.3 - G.t) / 0.3));
    const pop = age < 0.25 ? 0.4 + 0.6 * (1 - Math.pow(1 - age / 0.25, 3)) * 1.08 : 1 + Math.sin(age * 10) * 0.015;
    ctx.save();
    ctx.globalAlpha = out;
    ctx.translate(W / 2, H * 0.36); ctx.rotate(-0.04); ctx.scale(pop, pop);
    ctx.font = '26px "Luckiest Guy", sans-serif';
    // découpe en lignes
    const maxW = Math.min(W * 0.78, 640);
    const words = sh.text.split(' '); const lines = []; let cur = '';
    words.forEach(w => { const t2 = cur ? cur + ' ' + w : w; if (ctx.measureText(t2).width > maxW - 40 && cur) { lines.push(cur); cur = w; } else cur = t2; });
    if (cur) lines.push(cur);
    const lh = 32, bw = Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width)) + 50), bh = lines.length * lh + 46;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.roundRect(-bw / 2 + 6, -bh / 2 + 8, bw, bh, 16); ctx.fill();
    ctx.fillStyle = '#e2453c'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 16); ctx.fill(); ctx.stroke();
    // étiquette "Message pour Ben"
    ctx.font = '13px "Luckiest Guy", sans-serif';
    const tag = 'MESSAGE POUR BEN', tw = ctx.measureText(tag).width + 20;
    ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.roundRect(-tw / 2, -bh / 2 - 11, tw, 22, 11); ctx.fill();
    ctx.fillStyle = '#6a3b00'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tag, 0, -bh / 2);
    ctx.font = '26px "Luckiest Guy", sans-serif'; ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowOffsetY = 2;
    lines.forEach((l, i) => ctx.fillText(l, 0, -bh / 2 + 30 + lh / 2 + i * lh - 4));
    ctx.restore();
  }

  // ---------- Caméra ----------
  function updateCamera(dt) {
    if (G.putt) return;
    const b = G.ball;
    const vis = W / PPM;
    let tx;
    if (G.state === 'flight') tx = b.x - vis * (b.vx >= 0 ? 0.4 : 0.6);
    else tx = b.x - vis * (G.facing > 0 ? 0.42 : 0.62);
    tx = Math.max(-100, Math.min(G.course.ob + 40 - vis, tx));
    let ty = terrainH(b.x) - 12; // balle vers 2/3 de l'écran : de la place sous le doigt pour tirer
    const maxUp = (baseY() - 40) / PPM;
    if (b.y - ty > maxUp) ty = b.y - maxUp;
    const k = Math.min(1, dt * (G.state === 'flight' ? 6 : 3));
    G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k;
  }

  // ---------- Boucle ----------
  let last = performance.now();
  function frame(now) {
    const rdt = Math.min(0.05, (now - last) / 1000); last = now;
    G.t += rdt;
    // minuteries
    const due = G.timers.filter(t => t.at <= G.t); G.timers = G.timers.filter(t => t.at > G.t);
    due.forEach(t => t.fn());
    if (G.state === 'swing') { G.swingT += rdt; if (G.swingT >= 0.28) launch(); }
    if (G.state === 'flight') stepFlight(rdt * 1.7);
    if (G.state === 'putt-roll') stepPutt(rdt * 1.25);
    if (G.state === 'squirrel') stepSquirrel(rdt);
    if (G.state === 'elders' && G.eld) stepElders(rdt);
    if (G.state === 'car' && G.car) stepCar();
    if (G.state === 'meal' && G.meal) stepMeal();
    $('btn-mulligan').classList.toggle('hidden', !canMulligan());
    stepParticles(rdt);
    if (G.course && G.state !== 'title' && G.state !== 'car' && G.state !== 'meal') updateCamera(rdt);

    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (G.state === 'title') drawTitle();
    else if (G.state === 'end') drawEnd();
    else if (G.state === 'car' && G.car) drawCarScene();
    else if (G.state === 'meal' && G.meal) drawMealScene();
    else if (G.putt) drawGreen();
    else drawApproach(rdt);
    if (G.state !== 'title' && G.state !== 'end') drawSkyTint();
    if (G.state !== 'title' && G.state !== 'end' && G.state !== 'car' && G.state !== 'meal') drawWifePanel();
    drawShout();
    drawScreenParticles();
    if (G.state !== 'title') { if (Math.floor(G.t * 10) !== Math.floor((G.t - rdt) * 10)) updateHud(); }
    requestAnimationFrame(frame);
  }
  // attend les polices pour le canvas
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(frame));

  // outils de test (console) : window.__ben
  window.__ben = { startMeal, startGame, startElders, startCar, nextHole, shout, PPMv: () => 4.2, G, COURSES, HOLES, startHole, toPutting, finishHole, endGame, playFailVideo, splash, outOfBounds, squirrel, mulligan, duckFetch };
})();
