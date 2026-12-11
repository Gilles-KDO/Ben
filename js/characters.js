// Personnages dessinés en vectoriel (caricatures cartoon, aucune photo embarquée).
// Repère local : pieds en (0,0), personnage tourné vers la droite, ~115 unités de haut.
const Chars = (() => {
  const SKIN = '#f2c29b', SKIN_D = '#d99a73', OUT = '#3a2418';

  function line(ctx, x1, y1, x2, y2, w, col) {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function ell(ctx, x, y, rx, ry, fill, stroke, lw = 2, rot = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }
  // bras avec manche courte : épaule -> main
  function arm(ctx, sx, sy, hx, hy, sleeve) {
    const mx = sx + (hx - sx) * 0.35, my = sy + (hy - sy) * 0.35;
    line(ctx, sx, sy, hx, hy, 8.5, OUT);
    line(ctx, sx, sy, hx, hy, 6, SKIN);
    line(ctx, sx, sy, mx, my, 10, OUT);
    line(ctx, sx, sy, mx, my, 7.5, sleeve);
    ell(ctx, hx, hy, 4.2, 4.2, SKIN, OUT, 1.5);
  }

  // ---------- BEN ----------
  // pose : { club: angle (rad, 0 = club vers le bas, + = vers l'avant), mood: 'happy'|'sad'|'wow', arms: 'club'|'up'|'head'|'thumb'|'throw', t,
  //          jump: saute de joie, capT: secondes depuis qu'il a jeté sa casquette (undefined = casquette sur la tête) }
  function drawBen(ctx, x, y, s, facing = 1, pose = {}) {
    const t = pose.t || 0;
    const mood = pose.mood || 'happy';
    ctx.save();
    ctx.translate(x, y); ctx.scale(s * facing, s);
    const bob = pose.jump ? -Math.abs(Math.sin(t * 6.5)) * 22 : pose.arms === 'up' ? Math.abs(Math.sin(t * 8)) * -6 : 0;
    // casquette jetée (dessinée avant le saut : elle reste au sol)
    const capT = pose.capT;
    if (capT !== undefined) {
      const u = Math.min(1, capT / 0.9);
      const cx = 1 + 55 * u, cy = -106 + 100 * u - 140 * u * (1 - u);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(u * Math.PI * 2);
      drawCap(ctx, 0.8);
      ctx.restore();
    }
    // ombre fixe au sol pendant le saut
    if (pose.jump) ell(ctx, 0, 1, 20 + bob * 0.3, 4, 'rgba(0,0,0,.18)');
    ctx.translate(0, bob);

    // ombre
    ell(ctx, 0, 1, 20, 4, 'rgba(0,0,0,.22)');

    // jambes (chino beige) + chaussures
    ctx.lineJoin = 'round';
    const legs = [[-6, -2], [6, 3]];
    legs.forEach(([lx, fx]) => {
      ctx.fillStyle = '#d8c49a'; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx - 5, -34); ctx.lineTo(lx + 5, -34); ctx.lineTo(fx + 4.5, -5); ctx.lineTo(fx - 4.5, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(fx + 3, -3, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      line(ctx, fx - 4, 0.5, fx + 10, 0.5, 2, '#555');
    });

    // torse : polo blanc
    ctx.fillStyle = '#fbfbfb'; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -60); ctx.quadraticCurveTo(0, -64, 14, -60);
    ctx.lineTo(16, -34); ctx.quadraticCurveTo(0, -30, -16, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    // ceinture
    ctx.fillStyle = '#3b3b4f'; ctx.fillRect(-15.5, -36.5, 31, 3.5);
    // col + boutons
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(-7, -61); ctx.lineTo(0, -53); ctx.lineTo(-3, -62); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -61); ctx.lineTo(0, -53); ctx.lineTo(3, -62); ctx.closePath(); ctx.fill(); ctx.stroke();
    ell(ctx, 0, -50, 1, 1, '#999'); ell(ctx, 0, -46, 1, 1, '#999');
    // logo "B"
    ctx.fillStyle = '#1d3a8a'; ctx.fillRect(5, -52, 7, 7);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('B', 8.5, -48.2);

    // bras / club
    const shL = [-11, -56], shR = [11, -56];
    const arms = pose.arms || 'club';
    if (arms === 'club') {
      const a = pose.club ?? 0.2;
      const px = 2, py = -54, L = 26;
      const hx = px + Math.sin(a) * L, hy = py + Math.cos(a) * L;
      // club
      const cx2 = hx + Math.sin(a) * 40, cy2 = hy + Math.cos(a) * 40;
      line(ctx, hx, hy, cx2, cy2, 3, '#333');
      line(ctx, hx, hy, cx2, cy2, 1.5, '#c9ced6');
      ctx.save(); ctx.translate(cx2, cy2); ctx.rotate(-a);
      ctx.fillStyle = '#556'; ctx.strokeStyle = '#223'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(-2, -2, 10, 5, 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      arm(ctx, shL[0], shL[1], hx - 1, hy, '#fbfbfb');
      arm(ctx, shR[0], shR[1], hx + 1, hy + 1, '#fbfbfb');
    } else if (arms === 'up') {
      const w = Math.sin(t * 10) * 4;
      arm(ctx, shL[0], shL[1], -34 + w, -118, '#fbfbfb');
      arm(ctx, shR[0], shR[1], 34 - w, -120, '#fbfbfb');
      // club brandi
      line(ctx, 34 - w, -120, 46 - w, -160, 3, '#333'); line(ctx, 34 - w, -120, 46 - w, -160, 1.5, '#c9ced6');
    } else if (arms === 'throw') {
      // bras qui vient de lancer la casquette
      const u = Math.min(1, (capT || 0) / 0.35);
      arm(ctx, shL[0], shL[1], -16, -32, '#fbfbfb');
      arm(ctx, shR[0], shR[1], 10 + 18 * u, -108 + 40 * u, '#fbfbfb');
    } else if (arms === 'head') {
      arm(ctx, shL[0], shL[1], -18, -108, '#fbfbfb');
      arm(ctx, shR[0], shR[1], 20, -110, '#fbfbfb');
    } else if (arms === 'thumb') {
      arm(ctx, shL[0], shL[1], -16, -32, '#fbfbfb');
      arm(ctx, shR[0], shR[1], 24, -66, '#fbfbfb');
      // pouce levé
      ctx.fillStyle = SKIN; ctx.strokeStyle = OUT; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(22.5, -77, 3.5, 9, 2); ctx.fill(); ctx.stroke();
    }

    drawBenHead(ctx, 0, -84, mood, t, arms === 'head', capT !== undefined);
    if (arms === 'head') { ell(ctx, -18, -108, 5, 5, SKIN, OUT, 1.5); ell(ctx, 20, -110, 5, 5, SKIN, OUT, 1.5); }
    ctx.restore();
  }

  // casquette blanche de Ben (repère : centre de la calotte)
  function drawCap(ctx, k = 1) {
    ctx.save(); ctx.scale(k, k); ctx.translate(-1, 20);
    ctx.fillStyle = '#f7f7f7'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-19, -9); ctx.quadraticCurveTo(-20, -32, 1, -33); ctx.quadraticCurveTo(21, -32, 22, -12);
    ctx.quadraticCurveTo(2, -16, -19, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ececec';
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.quadraticCurveTo(30, -15, 37, -9); ctx.quadraticCurveTo(28, -6, 16, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawBenHead(ctx, hx, hy, mood, t, handsOnHead, capless) {
    ctx.save(); ctx.translate(hx, hy);
    // cou
    ctx.fillStyle = SKIN; ctx.fillRect(-5, 14, 10, 10);
    // oreille
    ell(ctx, -15, 2, 5, 7, SKIN, OUT, 2);
    ell(ctx, -15, 2, 2, 3.5, SKIN_D);
    // cheveux gris courts (côté / nuque)
    ctx.fillStyle = '#6b6660';
    ctx.beginPath(); ctx.ellipse(-13, -6, 9, 10, 0.3, 0, Math.PI * 2); ctx.fill();
    // visage : grosse tête caricature, mâchoire carrée, menton marqué
    ctx.fillStyle = SKIN; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.quadraticCurveTo(-18, 8, -12, 18);
    ctx.quadraticCurveTo(-2, 30, 10, 26);   // menton
    ctx.quadraticCurveTo(19, 22, 20, 12);
    ctx.quadraticCurveTo(22, 0, 19, -12);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // barbe de 3 jours très légère
    ctx.fillStyle = 'rgba(110,90,80,.09)';
    ctx.beginPath(); ctx.moveTo(-12, 12); ctx.quadraticCurveTo(-2, 30, 10, 26); ctx.quadraticCurveTo(19, 22, 20, 12); ctx.quadraticCurveTo(5, 16, -12, 12); ctx.fill();
    // joues
    ell(ctx, 13, 8, 4, 3, 'rgba(240,120,110,.35)');
    // sourcils
    const browY = mood === 'sad' ? -6 : mood === 'wow' ? -10 : -8;
    ctx.lineCap = 'round';
    line(ctx, 1, browY + (mood === 'sad' ? -1.5 : 0), 8, browY + (mood === 'sad' ? 1 : -1), 2.6, '#4d4640');
    line(ctx, 12, browY + (mood === 'sad' ? 1 : -1), 18, browY + (mood === 'sad' ? -1.5 : 0), 2.6, '#4d4640');
    // yeux (plissés quand il sourit, comme sur la photo)
    if (mood === 'happy') {
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(5, -1, 3.2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(15, -1, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      // pattes d'oie
      line(ctx, 19.5, -1, 21, -3, 1, '#a46e50'); line(ctx, 19.5, 0.5, 21.2, 0.8, 1, '#a46e50');
    } else {
      const r = mood === 'wow' ? 3.6 : 3;
      ell(ctx, 5, -2, r, r + 0.6, '#fff', OUT, 1.4);
      ell(ctx, 15, -2, r - 0.3, r + 0.4, '#fff', OUT, 1.4);
      ell(ctx, 6, -1.5, 1.6, 1.8, '#5a3a22'); ell(ctx, 15.5, -1.5, 1.5, 1.7, '#5a3a22');
    }
    // nez (généreux, caricature)
    ctx.fillStyle = SKIN; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.quadraticCurveTo(17, 6, 24, 9); ctx.quadraticCurveTo(25, 13, 19, 13); ctx.quadraticCurveTo(15, 13, 13, 11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10.5, 1); ctx.quadraticCurveTo(17, 6, 23.5, 9.5); ctx.quadraticCurveTo(24, 12.5, 19, 12.5); ctx.quadraticCurveTo(15, 12.5, 13, 10.5); ctx.closePath(); ctx.fill();
    // bouche
    if (mood === 'happy') {
      ctx.fillStyle = '#7a2a22'; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(3, 15); ctx.quadraticCurveTo(11, 24, 20, 15); ctx.quadraticCurveTo(11, 18, 3, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(4.5, 15.6); ctx.quadraticCurveTo(11, 18.2, 18.6, 15.6); ctx.quadraticCurveTo(11, 20, 4.5, 15.6); ctx.fill();
    } else if (mood === 'sad') {
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(5, 20); ctx.quadraticCurveTo(12, 14, 19, 19); ctx.stroke();
    } else {
      ell(ctx, 12, 18, 3.5, 4.5, '#7a2a22', OUT, 2);
    }
    if (capless) {
      // sans casquette : front dégagé, cheveux gris coupés court (comme sur la photo)
      ctx.fillStyle = SKIN; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-15, -11); ctx.quadraticCurveTo(-17, -33, 2, -34); ctx.quadraticCurveTo(21, -33, 20, -11); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-14.5, -11); ctx.quadraticCurveTo(-17, -33, 2, -34); ctx.quadraticCurveTo(21, -33, 19.5, -11); ctx.stroke();
      // cheveux : du haut du crâne vers la nuque, ligne frontale haute
      ctx.fillStyle = '#8d8880'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-15.5, -8); ctx.quadraticCurveTo(-18.5, -33, 2, -35.5); ctx.quadraticCurveTo(17, -35, 19.5, -25);
      ctx.quadraticCurveTo(12, -29, 4, -27.5); ctx.quadraticCurveTo(-4, -26, -8, -18); ctx.quadraticCurveTo(-10, -12, -11, -7);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // texture coupe courte
      ctx.strokeStyle = '#6d6862'; ctx.lineWidth = 1; ctx.lineCap = 'round';
      [[-12, -24, -9, -22], [-6, -30, -3, -28], [2, -32, 5, -30], [9, -32, 12, -30], [-13, -16, -11, -14]].forEach(([x1, y1, x2, y2]) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); });
      // petites rides du front (il est contrarié)
      ctx.strokeStyle = 'rgba(160,100,70,.6)'; ctx.lineWidth = 1;
      [-18, -14].forEach(y => { ctx.beginPath(); ctx.moveTo(3, y); ctx.quadraticCurveTo(10, y - 1.5, 16, y); ctx.stroke(); });
    }
    if (!capless) {
    // casquette blanche
    ctx.fillStyle = '#f7f7f7'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-19, -9); ctx.quadraticCurveTo(-20, -32, 1, -33); ctx.quadraticCurveTo(21, -32, 22, -12);
    ctx.quadraticCurveTo(2, -16, -19, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
    // coutures
    ctx.strokeStyle = '#ccc'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(2, -33); ctx.quadraticCurveTo(5, -22, 6, -14); ctx.stroke();
    // logo
    ctx.fillStyle = '#9aa1a8'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('B', 12, -21);
    // visière
    ctx.fillStyle = '#ececec'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.quadraticCurveTo(30, -15, 37, -9); ctx.quadraticCurveTo(28, -6, 16, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    // bouton
    ell(ctx, 1, -33, 2.4, 1.4, '#eee', OUT, 1.2);
    }
    // gouttes de sueur si triste
    if (mood === 'sad') {
      ctx.fillStyle = '#7fd0ff';
      const k = (t * 2) % 1;
      ctx.beginPath(); ctx.ellipse(-6, -4 + k * 10, 2, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ---------- SA FEMME ----------
  // buste (pour le panneau d'encouragements), tourné vers la droite
  function drawWife(ctx, x, y, s, t = 0, cheer = true, clap = false) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const HAIR = '#e6c47c', HAIR_D = '#c9a55c';
    // cheveux tirés en arrière : petite queue de cheval basse sur la nuque + mèches folles
    ctx.fillStyle = HAIR; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    const sw = Math.sin(t * 5) * 2;
    ctx.beginPath(); ctx.moveTo(-10, -50); ctx.quadraticCurveTo(-30 + sw, -46, -27 + sw, -26); ctx.quadraticCurveTo(-22, -34, -8, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2d48f'; ctx.beginPath(); ctx.ellipse(-11, -46, 3.2, 4, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // élastique/noeud
    ctx.strokeStyle = HAIR_D; ctx.lineWidth = 1;
    [[-18, -62, -32, -58], [-17, -56, -33, -48], [-15, -50, -28, -40]].forEach(([a, b, c, d], i) => {
      ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2 - 2, b - 6 + Math.sin(t * 4 + i) * 2, c + sw, d); ctx.stroke();
    });
    // corps : haut blanc à motifs verts
    ctx.fillStyle = '#fbfbf7';
    ctx.beginPath(); ctx.moveTo(-26, 10); ctx.quadraticCurveTo(-26, -22, -8, -28); ctx.lineTo(10, -28); ctx.quadraticCurveTo(28, -22, 28, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#4caf50';
    [[-16, -14], [2, -8], [18, -18], [-6, 4], [16, 4]].forEach(([px, py]) => {
      ctx.beginPath(); ctx.moveTo(px, py - 6); ctx.lineTo(px + 6, py); ctx.lineTo(px, py + 6); ctx.lineTo(px - 6, py); ctx.closePath(); ctx.fill();
    });
    ctx.restore();
    // collier
    ctx.strokeStyle = '#b89a5a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(1, -30, 9, 0.2, Math.PI - 0.2); ctx.stroke();
    if (!clap) {
    // bras qui encourage
    const w = cheer ? Math.sin(t * 9) * 0.35 : 0;
    ctx.save(); ctx.translate(22, -16); ctx.rotate(-1.9 + w);
    line(ctx, 0, 0, 30, 0, 9, OUT); line(ctx, 0, 0, 30, 0, 6.5, SKIN);
    line(ctx, 0, 0, 10, 0, 11, OUT); line(ctx, 0, 0, 10, 0, 8.5, '#fbfbf7');
    ell(ctx, 32, 0, 5, 5, SKIN, OUT, 1.5);
    ctx.restore();
    }
    // cou
    ctx.fillStyle = SKIN; ctx.fillRect(-4, -38, 9, 12);
    // tête
    ctx.save(); ctx.translate(0, -54);
    ctx.fillStyle = SKIN; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -8); ctx.quadraticCurveTo(-17, 10, -6, 18); ctx.quadraticCurveTo(4, 23, 12, 16); ctx.quadraticCurveTo(18, 8, 17, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    // oreilles dégagées
    ell(ctx, -15.5, 4, 3.2, 5.2, SKIN, OUT, 1.8); ell(ctx, 17.5, 4, 3.2, 5.2, SKIN, OUT, 1.8);
    // cheveux plaqués sur les tempes, coincés derrière les oreilles
    ctx.fillStyle = HAIR; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-19, -7); ctx.quadraticCurveTo(-21, 0, -18, 4); ctx.quadraticCurveTo(-15, -2, -9, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -7); ctx.quadraticCurveTo(22, 0, 20, 4); ctx.quadraticCurveTo(17, -2, 12, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
    // quelques mèches qui s'échappent
    ctx.strokeStyle = HAIR_D; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(20, -2); ctx.quadraticCurveTo(25, 6, 23, 16 + Math.sin(t * 4) * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-19, -2); ctx.quadraticCurveTo(-24, 6, -21, 15 + Math.sin(t * 4 + 1) * 1.5); ctx.stroke();
    // yeux bleus
    ell(ctx, -4, 1, 3.2, 3.6, '#fff', OUT, 1.3); ell(ctx, 8, 1, 3.2, 3.6, '#fff', OUT, 1.3);
    ell(ctx, -3.5, 1.5, 1.9, 2.1, '#3f86c6'); ell(ctx, 8.5, 1.5, 1.9, 2.1, '#3f86c6');
    ell(ctx, -3.5, 1.5, 0.8, 0.9, '#123'); ell(ctx, 8.5, 1.5, 0.8, 0.9, '#123');
    // cils
    line(ctx, -7.5, -1.5, -8.5, -3, 1.2, OUT); line(ctx, 11.5, -1.5, 12.5, -3, 1.2, OUT);
    // sourcils
    line(ctx, -7, -5, -1, -5.5, 1.6, HAIR_D); line(ctx, 5, -5.5, 11, -5, 1.6, HAIR_D);
    // nez
    ctx.strokeStyle = SKIN_D; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(2, 2); ctx.quadraticCurveTo(4, 8, 1, 10); ctx.stroke();
    // joues + sourire
    ell(ctx, -7, 9, 3, 2, 'rgba(240,120,110,.35)'); ell(ctx, 11, 9, 3, 2, 'rgba(240,120,110,.35)');
    ctx.fillStyle = '#b8434a'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-3, 13); ctx.quadraticCurveTo(2, 19, 8, 13); ctx.quadraticCurveTo(2, 15, -3, 13); ctx.fill(); ctx.stroke();
    // boucle d'oreille
    ell(ctx, -15.5, 10.5, 1.5, 1.5, '#e8d18a'); ell(ctx, 17.5, 10.5, 1.5, 1.5, '#e8d18a');
    // casquette blanche
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-18, -6); ctx.quadraticCurveTo(-18, -30, 1, -30); ctx.quadraticCurveTo(20, -30, 20, -6); ctx.quadraticCurveTo(1, -12, -18, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e9edf1';
    ctx.beginPath(); ctx.moveTo(-14, -9); ctx.quadraticCurveTo(1, -16, 24, -9); ctx.quadraticCurveTo(26, -3, 18, -3); ctx.quadraticCurveTo(1, -7, -12, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (clap) {
      // elle applaudit : les deux mains se rejoignent devant elle, à hauteur du visage
      const gap = 2 + Math.abs(Math.sin(t * 11)) * 10;
      [[-16, -20, 30 - gap, -44], [22, -20, 30 + gap, -46]].forEach(([sx, sy, hx, hy]) => {
        line(ctx, sx, sy, hx, hy, 9, OUT); line(ctx, sx, sy, hx, hy, 6.5, SKIN);
        ell(ctx, hx, hy, 5, 6.5, SKIN, OUT, 1.5);
      });
      if (gap < 5) { ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 2.2; [[36, -54, 42, -60], [30, -58, 31, -66], [40, -44, 48, -45]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }); }
    }
    ctx.restore();
  }

  // Bulle de BD
  function bubble(ctx, x, y, text, { maxW = 230, color = '#fff', textColor = '#213', tail = 'down', font = 'bold 15px "Baloo 2", sans-serif', alpha = 1 } = {}) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = font;
    const words = text.split(' ');
    const lines = []; let cur = '';
    words.forEach(w => {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
    });
    if (cur) lines.push(cur);
    const lh = 17;
    const w = Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width))) + 22;
    const h = lines.length * lh + 12;
    let bx = x - w / 2, by = tail === 'down' ? y - h - 12 : y + 12;
    const W = ctx.canvas._logicalW || 800;
    bx = Math.max(6, Math.min(W - w - 6, bx));
    if (by < 4) by = 4;
    ctx.fillStyle = color; ctx.strokeStyle = '#213'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(bx, by, w, h, 12); ctx.fill(); ctx.stroke();
    // queue
    const tx = Math.max(bx + 14, Math.min(bx + w - 14, x));
    ctx.beginPath();
    if (tail === 'down') { ctx.moveTo(tx - 8, by + h - 1); ctx.lineTo(tx, by + h + 12); ctx.lineTo(tx + 8, by + h - 1); }
    else if (tail === 'up') { ctx.moveTo(tx - 8, by + 1); ctx.lineTo(tx, by - 12); ctx.lineTo(tx + 8, by + 1); }
    ctx.fill(); ctx.stroke();
    ctx.fillRect(tx - 6.5, tail === 'down' ? by + h - 3 : by + 1, 13, 3);
    ctx.fillStyle = textColor; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    lines.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + 7 + i * lh));
    ctx.restore();
  }

  return { drawBen, drawWife, bubble };
})();
