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

    drawBenHead(ctx, 0, -84, mood, t, arms === 'head', capT !== undefined, pose);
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

  function drawBenHead(ctx, hx, hy, mood, t, handsOnHead, capless, pose = {}) {
    const red = pose.red || 0;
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
    // colère : le visage vire au rouge
    if (red > 0) { ctx.fillStyle = `rgba(226,48,36,${0.55 * red})`; ctx.fill(); ell(ctx, -15, 2, 5, 7, `rgba(226,48,36,${0.55 * red})`); }
    // barbe de 3 jours très légère
    ctx.fillStyle = 'rgba(110,90,80,.09)';
    ctx.beginPath(); ctx.moveTo(-12, 12); ctx.quadraticCurveTo(-2, 30, 10, 26); ctx.quadraticCurveTo(19, 22, 20, 12); ctx.quadraticCurveTo(5, 16, -12, 12); ctx.fill();
    // joues
    ell(ctx, 13, 8, 4, 3, 'rgba(240,120,110,.35)');
    // sourcils
    const browY = mood === 'sad' ? -6 : mood === 'wow' ? -10 : -8;
    ctx.lineCap = 'round';
    if (mood === 'angry') {
      // sourcils froncés en V
      line(ctx, 0, -10, 9, -5, 3, '#4d4640'); line(ctx, 12, -5, 19, -10, 3, '#4d4640');
    } else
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
    } else if (mood === 'angry') {
      // dents serrées
      ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(4, 14.5, 15, 6, 2); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(4, 17.5); ctx.lineTo(19, 17.5);
      [8, 11.5, 15].forEach(x => { ctx.moveTo(x, 14.5); ctx.lineTo(x, 20.5); }); ctx.stroke();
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
    // fumée qui sort des oreilles (colère)
    if (pose.steam) {
      for (let i = 0; i < 4; i++) {
        const k = ((t * 1.3) + i / 4) % 1;
        ctx.fillStyle = `rgba(245,245,245,${0.9 * (1 - k)})`; ctx.strokeStyle = `rgba(120,120,120,${0.6 * (1 - k)})`; ctx.lineWidth = 1.2;
        [[-18, 0, -1], [22, 0, 1]].forEach(([ex, ey, d]) => {
          const px = ex + d * (4 + k * 16) + Math.sin(k * 9 + i) * 2, py = ey - 4 - k * 26, r = 2.5 + k * 6;
          ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        });
      }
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
  function drawWife(ctx, x, y, s, t = 0, cheer = true, clap = false, blush = false, annoyed = false) {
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
    if (!clap && !blush && !annoyed) {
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
    if (annoyed) {
      // dépitée : sourcils froncés, bouche en biais
      line(ctx, -7, -6, -1, -4, 1.8, HAIR_D); line(ctx, 5, -4, 11, -6, 1.8, HAIR_D);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-2, 15); ctx.quadraticCurveTo(3, 13, 8, 14.5); ctx.stroke();
    } else if (blush) {
      // elle rougit de la situation : grosses joues rouges, petite moue gênée
      ell(ctx, -7, 8, 6, 4, 'rgba(232,60,60,.6)'); ell(ctx, 11, 8, 6, 4, 'rgba(232,60,60,.6)');
      ctx.strokeStyle = 'rgba(200,40,40,.7)'; ctx.lineWidth = 1;
      [[-10, 6.5], [-7.5, 6.5], [-5, 6.5], [8, 6.5], [10.5, 6.5], [13, 6.5]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a - 1.2, b + 3); ctx.stroke(); });
      ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-2, 15); ctx.quadraticCurveTo(0, 13, 2, 15); ctx.quadraticCurveTo(4, 17, 6, 14.5); ctx.stroke();
      // goutte de gêne
      ctx.fillStyle = '#7fd0ff'; ctx.strokeStyle = '#3a8fc4'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(22, -14); ctx.quadraticCurveTo(27, -6, 22, -4); ctx.quadraticCurveTo(17, -6, 22, -14); ctx.fill(); ctx.stroke();
    } else {
    // joues + sourire
    ell(ctx, -7, 9, 3, 2, 'rgba(240,120,110,.35)'); ell(ctx, 11, 9, 3, 2, 'rgba(240,120,110,.35)');
    ctx.fillStyle = '#b8434a'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-3, 13); ctx.quadraticCurveTo(2, 19, 8, 13); ctx.quadraticCurveTo(2, 15, -3, 13); ctx.fill(); ctx.stroke();
    }
    // boucle d'oreille
    ell(ctx, -15.5, 10.5, 1.5, 1.5, '#e8d18a'); ell(ctx, 17.5, 10.5, 1.5, 1.5, '#e8d18a');
    // casquette blanche
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-18, -6); ctx.quadraticCurveTo(-18, -30, 1, -30); ctx.quadraticCurveTo(20, -30, 20, -6); ctx.quadraticCurveTo(1, -12, -18, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e9edf1';
    ctx.beginPath(); ctx.moveTo(-14, -9); ctx.quadraticCurveTo(1, -16, 24, -9); ctx.quadraticCurveTo(26, -3, 18, -3); ctx.quadraticCurveTo(1, -7, -12, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    if (annoyed) {
      // bras croisés
      line(ctx, -18, -14, 18, -6, 10, OUT); line(ctx, -18, -14, 18, -6, 7.5, '#fbfbf7');
      line(ctx, 20, -14, -16, -4, 10, OUT); line(ctx, 20, -14, -16, -4, 7.5, '#fbfbf7');
      ell(ctx, 19, -6, 4.5, 4.5, SKIN, OUT, 1.5); ell(ctx, -17, -4, 4.5, 4.5, SKIN, OUT, 1.5);
    }
    if (blush) {
      // une main sur la joue, gênée
      line(ctx, 22, -20, 18, -48, 9, OUT); line(ctx, 22, -20, 18, -48, 6.5, SKIN);
      ell(ctx, 18, -48, 5, 6.5, SKIN, OUT, 1.5);
    }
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


  // ---------- LE COUPLE DE GOLFEURS ÂGÉS ----------
  // Repère : pieds en (0,0), tourné vers la droite, ~100 unités de haut (un peu plus petits que Ben).
  // o : { female, t, walk (phase de marche, undefined = immobile), jump (hauteur du saut), shocked, cart }
  function drawElder(ctx, x, y, s, facing = 1, o = {}) {
    const t = o.t || 0, f = !!o.female;
    ctx.save(); ctx.translate(x, y); ctx.scale(s * facing, s);
    const jump = o.jump || 0;
    ell(ctx, 0, 1, 16 - jump * 0.2, 3.5, 'rgba(0,0,0,.2)');
    // chariot + sac de golf (tiré derrière le monsieur, il ne saute pas avec lui)
    if (o.cart) {
      const cx = -34;
      // poignée jusqu'à la main
      line(ctx, -9, -44 - jump, cx + 6, -40, 2.5, '#444');
      // sac
      ctx.save(); ctx.translate(cx, -6); ctx.rotate(-0.25);
      ctx.fillStyle = '#8a2b2b'; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(-8, -46, 16, 46, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8d9b0'; ctx.fillRect(-8, -30, 16, 4); ctx.strokeRect(-8, -30, 16, 4);
      // têtes de clubs + couvre-clubs à pompon
      line(ctx, -4, -46, -6, -58, 2, '#999'); line(ctx, 1, -46, 1, -60, 2, '#999'); line(ctx, 5, -46, 8, -57, 2, '#999');
      ell(ctx, -6, -60, 4, 4, '#2e7d32', OUT, 1.5); ell(ctx, 1, -63, 4.5, 4.5, '#f2c230', OUT, 1.5); ell(ctx, 8, -59, 3.5, 3.5, '#1d3a8a', OUT, 1.5);
      ctx.restore();
      // cadre + roues
      line(ctx, cx - 6, -2, cx + 10, -40, 2.5, '#555');
      ell(ctx, cx - 6, -5, 5.5, 5.5, '#333', OUT, 1.5); ell(ctx, cx - 6, -5, 2, 2, '#bbb');
    }
    ctx.translate(0, -jump);
    const sw = o.walk === undefined ? 0 : Math.sin(o.walk) * 0.38;
    // jambes
    const pants = f ? '#f5f5f5' : '#8d9bb5';
    [[-4, sw], [4, -sw]].forEach(([lx, a]) => {
      ctx.save(); ctx.translate(lx, -32); ctx.rotate(a);
      if (f) { line(ctx, 0, 6, 0, 28, 6.5, OUT); line(ctx, 0, 6, 0, 28, 4.5, SKIN); }
      else {
        ctx.fillStyle = pants; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(-4.5, 0); ctx.lineTo(4.5, 0); ctx.lineTo(4, 27); ctx.lineTo(-4, 27); ctx.closePath(); ctx.fill(); ctx.stroke();
        // carreaux
        ctx.strokeStyle = 'rgba(160,40,40,.55)'; ctx.lineWidth = 1;
        ctx.beginPath(); [8, 16, 24].forEach(yy => { ctx.moveTo(-4, yy); ctx.lineTo(4, yy); }); ctx.moveTo(0, 0); ctx.lineTo(0, 27); ctx.stroke();
      }
      ctx.fillStyle = f ? '#fff' : '#6b3e22'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(3, 29, 7, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    // jupette plissée (madame)
    if (f) {
      ctx.fillStyle = '#9fd3e8'; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-11, -36); ctx.lineTo(11, -36); ctx.lineTo(14, -20); ctx.lineTo(-14, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(40,90,120,.5)'; ctx.lineWidth = 1; ctx.beginPath();
      [-7, -2, 3, 8].forEach(px => { ctx.moveTo(px, -36); ctx.lineTo(px * 1.25, -20); }); ctx.stroke();
    }
    // buste (bien droit)
    ctx.save(); ctx.rotate(0.02);
    const top = f ? '#f48fb1' : '#2f5d8a';
    ctx.fillStyle = top; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, -60); ctx.quadraticCurveTo(0, -64, 12, -60); ctx.lineTo(13, -34); ctx.quadraticCurveTo(0, -31, -13, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!f) {
      // pull sans manches à losanges sur polo blanc
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#c9a227';
      [[-6, -50], [6, -50], [0, -42], [-6, -36], [6, -36]].forEach(([px, py]) => { ctx.beginPath(); ctx.moveTo(px, py - 5); ctx.lineTo(px + 4, py); ctx.lineTo(px, py + 5); ctx.lineTo(px - 4, py); ctx.closePath(); ctx.fill(); });
      ctx.restore();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-5, -62); ctx.lineTo(0, -54); ctx.lineTo(5, -62); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-6, -62); ctx.lineTo(0, -56); ctx.lineTo(-2, -63); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -62); ctx.lineTo(0, -56); ctx.lineTo(2, -63); ctx.closePath(); ctx.fill(); ctx.stroke();
      // collier de perles
      for (let i = 0; i < 7; i++) { const a = 0.3 + i / 6 * (Math.PI - 0.6); ell(ctx, Math.cos(a) * 7, -60 + Math.sin(a) * 4, 1.2, 1.2, '#fff', '#bbb', 0.6); }
    }
    // bras
    const sleeve = f ? top : '#fbfbfb';
    if (o.shocked) {
      // bras levés, mains en l'air (monsieur garde une main sur son chariot)
      if (o.cart) arm(ctx, -10, -56, -11, -44, sleeve); else arm(ctx, -10, -56, -22, -82, sleeve);
      arm(ctx, 10, -56, 22, -84, sleeve);
    } else if (o.cart) {
      arm(ctx, -10, -56, -9 - 2, -44, sleeve);
      arm(ctx, 10, -56, 12 + sw * 14, -34, sleeve);
    } else {
      arm(ctx, -10, -56, -10 - sw * 14, -34, sleeve);
      arm(ctx, 10, -56, 10 + sw * 14, -34, sleeve);
    }
    // tête
    ctx.save(); ctx.translate(2, -76);
    ctx.fillStyle = SKIN; ctx.fillRect(-4, 8, 8, 8);
    const HAIR = '#d5d5d8', HAIR_D = '#a9a9ae';
    if (f) {
      // permanente grise bouclée
      ctx.fillStyle = HAIR; ctx.strokeStyle = HAIR_D; ctx.lineWidth = 1.2;
      [[-13, -8, 6], [-14, 1, 6], [-10, 8, 5], [-6, -14, 6], [2, -16, 6], [10, -14, 6], [14, -6, 5], [14, 3, 4.5]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(a, b, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
    }
    ctx.fillStyle = SKIN; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(1, 0, 12.5, 13.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ell(ctx, -11, 2, 3.2, 4.5, SKIN, OUT, 1.6);
    if (!f) {
      // couronne de cheveux gris, dessus dégarni
      ctx.fillStyle = HAIR; ctx.strokeStyle = HAIR_D; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(-10, -3, 4.5, 6.5, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(-6, 6, 4, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    // une seule petite ride, discrète
    ctx.strokeStyle = 'rgba(150,95,70,.3)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(1, -8); ctx.quadraticCurveTo(5, -9, 9, -8); ctx.stroke();
    // lunettes rondes
    ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 1.3;
    const er = o.shocked ? 4.2 : 3.6;
    ctx.beginPath(); ctx.arc(3, -1, er, 0, Math.PI * 2); ctx.moveTo(14 + er, -1); ctx.arc(14, -1, er, 0, Math.PI * 2); ctx.moveTo(6.5, -1.5); ctx.lineTo(10.5, -1.5); ctx.moveTo(-0.6, -1.5); ctx.lineTo(-9, 0); ctx.stroke();
    if (o.shocked) { ell(ctx, 3, -1, 2.6, 2.6, '#fff', OUT, 0.8); ell(ctx, 14, -1, 2.4, 2.4, '#fff', OUT, 0.8); ell(ctx, 3.5, -1, 1, 1, '#222'); ell(ctx, 14.3, -1, 1, 1, '#222'); }
    else { ell(ctx, 3.5, -1, 1.2, 1.3, '#222'); ell(ctx, 14.3, -1, 1.1, 1.3, '#222'); }
    // nez
    ctx.fillStyle = SKIN_D; ctx.beginPath(); ctx.ellipse(12, 4, 3, 2.4, 0.3, 0, Math.PI * 2); ctx.fill();
    // bouche (+ moustache blanche pour monsieur)
    if (o.shocked) ell(ctx, 8, 9.5, 2.6, 3.2, '#7a2a22', OUT, 1.4);
    else { ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(4, 9); ctx.quadraticCurveTo(8, 11.5, 12, 9); ctx.stroke(); }
    if (!f) { ctx.fillStyle = '#f0f0f0'; ctx.strokeStyle = HAIR_D; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(4, 7.5); ctx.quadraticCurveTo(9, 3.5, 15, 7); ctx.quadraticCurveTo(10, 8.5, 4, 7.5); ctx.fill(); ctx.stroke(); }
    else { ell(ctx, 8, 5, 2.6, 1.6, 'rgba(240,120,110,.45)'); ell(ctx, -10, 7, 1.4, 1.4, '#fff', '#bbb', 0.6); }
    // couvre-chef : casquette plate en tweed (monsieur), visière blanche (madame)
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
    if (!f) {
      ctx.fillStyle = '#8b7355';
      ctx.beginPath(); ctx.moveTo(-13, -5); ctx.quadraticCurveTo(-12, -17, 2, -16); ctx.quadraticCurveTo(15, -15, 19, -8); ctx.quadraticCurveTo(4, -6, -13, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(70,50,30,.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-8, -13); ctx.lineTo(12, -9); ctx.moveTo(-4, -15.5); ctx.lineTo(-6, -6); ctx.moveTo(4, -16); ctx.lineTo(3, -6); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(-12, -9); ctx.quadraticCurveTo(2, -13, 13, -9); ctx.lineTo(13, -6); ctx.quadraticCurveTo(2, -10, -12, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e9edf1'; ctx.beginPath(); ctx.moveTo(9, -9); ctx.quadraticCurveTo(20, -10, 25, -5); ctx.quadraticCurveTo(18, -4, 9, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    ctx.restore(); // buste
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
    const px = parseFloat((font.match(/(\d+(?:\.\d+)?)px/) || [0, 15])[1]);
    const lh = Math.round(px * 1.15);
    const w = Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width))) + 22;
    const h = lines.length * lh + Math.round(px * 0.8);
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
    lines.forEach((l, i) => ctx.fillText(l, bx + w / 2, by + Math.round(px * 0.47) + i * lh));
    ctx.restore();
  }

  return { drawBen, drawWife, drawElder, bubble };
})();
