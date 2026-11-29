/* Squelette humain dessiné en SVG (vue de face + vue de dos) et muscles à mettre en surbrillance.
   Coordonnées : chaque vue fait 300 x 880, la moitié gauche est dessinée puis copiée en miroir. */
(function () {
  const f1 = n => (+n).toFixed(1);
  const P = d => `<path d="${d}"/>`;
  const E = (x, y, rx, ry, r) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"${r ? ` transform="rotate(${r} ${x} ${y})"` : ''}/>`;
  const R = (x, y, w, h, r) => `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${r}"/>`;
  const LB = (x1, y1, x2, y2, w1, wm, w2) => {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return P(`M${f1(x1 + nx * w1 / 2)},${f1(y1 + ny * w1 / 2)} Q${f1(mx + nx * wm / 2)},${f1(my + ny * wm / 2)} ${f1(x2 + nx * w2 / 2)},${f1(y2 + ny * w2 / 2)} L${f1(x2 - nx * w2 / 2)},${f1(y2 - ny * w2 / 2)} Q${f1(mx - nx * wm / 2)},${f1(my - ny * wm / 2)} ${f1(x1 - nx * w1 / 2)},${f1(y1 - ny * w1 / 2)}Z`);
  };
  const S = (d, w, c) => ({ d, w, c });
  const MIR = 'transform="translate(300 0) scale(-1 1)"';

  function layer(o, pfx) {
    const sh = (o.c || []).join('') + `${(o.s || []).join('')}<g ${MIR}>${(o.s || []).join('')}</g>`;
    const sp = (a, add) => (a || []).map(k => `<path d="${k.d}" stroke-width="${k.w + add}"${k.c && !add ? ` class="${k.c}"` : ''}/>`).join('');
    const st = add => sp(o.cs, add) + sp(o.ss, add) + `<g ${MIR}>${sp(o.ss, add)}</g>`;
    const dt = (o.cd || []).join('') + `${(o.d || []).join('')}<g ${MIR}>${(o.d || []).join('')}</g>`;
    const ln = (o.cl || []).join('') + `${(o.l || []).join('')}<g ${MIR}>${(o.l || []).join('')}</g>`;
    return `<g class="bo">${sh}</g><g class="so">${st(3)}</g><g class="bf" fill="url(#${pfx}bone)">${sh}</g><g class="sf">${st(0)}</g><g class="dt">${dt}</g><g class="ln">${ln}</g>`;
  }
  function hand() {
    const st = [];
    for (let i = 0; i < 4; i++) {
      const sc = [.95, 1, .96, .82][i]; let x = 52 + i * 5.6, y = 471; const dx = (i - 1.2) * .09;
      for (const s of [22, 14, 9, 7].map(v => v * sc)) { const x2 = x + dx * s, y2 = y + s; st.push(S(`M${f1(x)},${f1(y)} L${f1(x2)},${f1(y2)}`, i == 3 ? 3 : 3.6)); x = x2 + dx * 2.6; y = y2 + 2.6; }
    }
    let x = 48, y = 466;
    for (const s of [15, 11, 8]) { const x2 = x - s * .5, y2 = y + s * .85; st.push(S(`M${f1(x)},${f1(y)} L${f1(x2)},${f1(y2)}`, 4)); x = x2 - 1.3; y = y2 + 2.2; }
    return st;
  }
  function toes() {
    const st = [];
    for (let j = 0; j < 5; j++) {
      const bx = 129 - j * 6.6, tx = 133 - j * 8.4, mx = bx + (tx - bx) * .7;
      st.push(S(`M${f1(bx)},806 L${f1(mx)},826`, j ? 3.4 : 5.2));
      st.push(S(`M${f1(mx + (tx - mx) * .1)},829 L${f1(tx)},${840 - j}`, j ? 3 : 4.6));
    }
    return st;
  }
  const arm = back => ({
    s: [E(92, 174, 12, 12), LB(91, 182, 73, 310, 13, 8, 13), E(73, 316, 15, 7), E(57, 462, 12, 8),
      LB(65, 334, 52, 448, 6, 4, 10), E(65, 329, 6, 3.5), LB(78, 326, 64, 450, 9, 4, 6)].concat(back ? [E(76, 328, 7, 8)] : []),
    ss: hand(), d: back ? [E(73, 312, 4, 3)] : []
  });
  const legs = back => ({
    s: [E(108, 414, 11, 11), LB(108, 414, 93, 422, 10, 8, 10), E(92, 420, 8, 11), E(106, 440, 4, 4), LB(96, 426, 112, 588, 15, 10, 14), E(113, 594, 15, 10),
      E(116, 616, 17, 7), LB(116, 618, 122, 786, 18, 9, 11), E(126, 790, 7, 6), E(100, 626, 5, 5), LB(100, 628, 104, 790, 5, 3, 5), E(104, 794, 5, 7)]
      .concat(back ? [E(116, 800, 10, 6), E(118, 814, 10, 13)] : [E(116, 632, 5, 5), E(116, 800, 11, 6)]),
    ss: back ? [S('M108,826 L104,836', 3), S('M126,826 L130,836', 3)] : toes(),
    l: back ? [P('M106,450 Q101,520 110,580'), P('M112,640 L124,660')] : []
  });
  const skullF = [
    { c: [E(150, 58, 36, 42), P('M117,64 Q114,92 126,106 Q138,114 150,114 Q162,114 174,106 Q186,92 183,64Z')],
      d: [E(136, 72, 9.5, 8.5)], cd: [P('M150,82 Q155,92 154,99 L146,99 Q145,92 150,82Z')], l: [P('M126,90 Q132,96 140,96')], cl: [P('M128,38 Q150,30 172,38')] },
    { c: [P('M124,100 Q124,126 136,134 Q150,140 164,134 Q176,126 176,100 Q170,104 168,112 Q160,124 150,124 Q140,124 132,112 Q130,104 124,100Z')],
      cl: [P('M134,108 L166,108'), P('M138,104 L138,112 M144,104 L144,113 M150,104 L150,113 M156,104 L156,113 M162,104 L162,112')] }
  ];
  function front() {
    const xl = [124, 114, 107, 102, 99, 97, 96, 97, 100, 105], ribs = [], cart = [S('M145,238 Q134,262 108,290', 4, 'cart')];
    for (let i = 0; i < 10; i++) {
      const ys = 166 + i * 11; let A;
      if (i <= 6) { A = [132 - i * .6, ys + 4 + i * .8]; cart.push(S(`M146,${f1(ys - 1 + i * .6)} Q139,${f1(ys + 2 + i)} ${f1(A[0])},${f1(A[1])}`, 3.5, 'cart')); }
      else A = [[134, 262], [125, 271], [116, 281]][i - 7];
      ribs.push(S(`M${f1(A[0])},${f1(A[1])} Q${xl[i] - 9},${f1((A[1] + ys) / 2 + 14)} ${xl[i] + 3},${ys - 3}`, i < 2 ? 6 : 5));
    }
    const sp = []; for (let i = 0; i < 7; i++) sp.push(R(150, 118 + i * 6, 14 + i * .6, 4.5, 2)); for (let i = 0; i < 12; i++) sp.push(R(150, 160 + i * 11.2, 16 + i * .6, 8, 2.5));
    const lum = []; for (let i = 0; i < 5; i++) lum.push(R(150, 298 + i * 12, 24 + i, 10, 3));
    const sac = []; for (let i = 0; i < 4; i++) sac.push(E(144, 368 + i * 11, 2, 2.2));
    return [{ c: sp }, { ss: ribs.concat(cart) },
      { c: [P('M142,160 L158,160 L160,176 L156,180 L157,244 L150,254 L143,244 L144,180 L140,176Z')], s: [E(106, 168, 5, 3, 30)], ss: [S('M144,160 C130,167 112,149 96,153', 6.5)] },
      { c: lum.concat([P('M136,356 L164,356 Q162,384 156,404 L150,414 L144,404 Q138,384 136,356Z')]),
        s: [P('M144,362 Q128,350 110,348 Q94,350 88,366 Q86,380 94,385 Q97,394 100,400 Q104,408 102,414 Q108,430 124,440 Q136,447 147,447 L147,436 Q134,430 130,420 Q126,404 132,392 Q140,378 146,376Z')],
        d: [E(126, 428, 7, 9, -20)].concat(sac), l: [P('M100,362 Q112,368 122,388')] },
      arm(false), legs(false), { s: [E(114, 600, 10, 12)] }, ...skullF];
  }
  function back() {
    const xl = [118, 106, 98, 93, 90, 88, 88, 89, 92, 97, 108, 118], ribs = [];
    for (let i = 0; i < 12; i++) { const ys = 164 + i * 11.5, end = i > 9 ? ys + 8 : ys + 18; ribs.push(S(`M139,${f1(ys)} C${f1((139 + xl[i]) / 2)},${f1(ys - 8)} ${xl[i] - 4},${f1(ys - 2)} ${xl[i]},${f1(end)}`, i < 2 ? 6 : 5)); }
    const sp = [], spl = [];
    for (let i = 0; i < 7; i++) { const y = 114 + i * 6.3; sp.push(R(150, y, 22, 3.2, 1.5), R(150, y, 9, 5, 2)); }
    for (let i = 0; i < 12; i++) { const y = 160 + i * 11.6; sp.push(R(150, y, 26 + i * .4, 4, 2), R(150, y, 11, 9, 2.5)); spl.push(P(`M150,${f1(y - 3)} L150,${f1(y + 3)}`)); }
    for (let i = 0; i < 5; i++) { const y = 302 + i * 11.5; sp.push(R(150, y, 34 + i, 4.5, 2), R(150, y, 14, 10, 3)); spl.push(P(`M150,${f1(y - 3)} L150,${f1(y + 3)}`)); }
    const sac = []; for (let i = 0; i < 4; i++) sac.push(E(143, 368 + i * 11, 2.2, 2.4));
    return [{ ss: ribs }, { c: sp, cl: spl }, arm(true),
      { ss: [S('M144,160 C130,167 112,149 96,153', 6)] },
      { s: [P('M130,172 L104,166 Q96,168 95,176 Q100,198 112,228 Q120,246 125,254 Q129,256 131,250 Q130,214 130,172Z'), E(90, 158, 8, 5.5, -20)], ss: [S('M131,192 Q112,180 93,161', 6)] },
      { c: [P('M135,356 L165,356 Q163,386 158,404 L150,418 L142,404 Q137,386 135,356Z'), R(150, 424, 5, 9, 2)],
        s: [P('M146,360 Q130,346 112,346 Q95,348 88,364 Q86,380 96,390 Q100,402 104,414 Q110,432 118,440 L130,446 Q134,438 130,430 Q124,418 126,404 Q132,384 146,372Z'), E(124, 442, 8, 6)],
        d: sac, l: [P('M98,360 Q112,364 124,380')] },
      legs(true),
      { c: [E(150, 60, 37, 44)], s: [E(122, 94, 5, 7)], cl: [P('M122,46 Q150,30 178,46'), P('M150,17 L150,36')] }];
  }

  /* Formes des muscles (moitié gauche de chaque vue). */
  const SHAPES = {
    deltoide: { f: 'M116,158 Q102,148 88,155 Q74,166 76,190 Q79,214 84,240 Q90,216 98,198 Q106,176 116,158Z', b: 'M128,188 L92,158 Q76,166 76,192 Q79,216 84,240 Q94,214 104,200 Q116,190 128,188Z' },
    pectoral: { f: 'M146,164 L146,248 Q128,262 110,248 Q98,228 90,204 L96,192 Q106,176 118,160 Q132,158 146,164Z' },
    biceps: { f: 'M96,184 L104,184 C106,230 90,290 72,330 L68,346 L64,344 C66,300 74,250 90,210Z' },
    abdo: { f: 'M133,252 L148,252 L148,440 L140,440 Q134,400 132,340Z' },
    quadri: { f: 'M98,396 C84,440 84,520 98,582 Q112,596 130,586 C140,548 136,470 122,428 Q112,412 98,396Z' },
    trapeze: { b: 'M150,102 C146,126 128,142 104,150 L90,158 L96,166 L128,190 L150,300Z' },
    dorsal: { b: 'M150,236 L150,352 Q128,362 100,354 Q90,320 94,274 Q96,236 102,206 L108,204 Q122,232 150,236Z' },
    triceps: { b: 'M100,184 C108,218 98,282 86,324 L70,326 C64,292 70,232 88,194Z' },
    fessier: { b: 'M118,356 Q140,368 148,408 Q146,440 126,462 Q104,470 92,452 Q86,420 96,390 Q104,364 118,356Z' },
    ischio: { b: 'M116,442 L134,442 C140,500 138,560 132,624 L122,626 Q118,590 115,566 Q112,590 104,628 L94,626 C96,560 102,500 116,442Z' },
    sural: { b: 'M104,604 Q90,640 96,690 Q104,728 114,744 L116,806 L122,806 L124,744 Q136,728 140,690 Q144,640 128,604 Q116,614 104,604Z' }
  };
  function muscles(vk, pfx) {
    return Object.keys(SHAPES).filter(id => SHAPES[id][vk]).map(id => {
      const d = SHAPES[id][vk];
      const g = `<path class="halo" d="${d}" vector-effect="non-scaling-stroke"/><path class="body" d="${d}" fill="url(#${pfx}musc)" vector-effect="non-scaling-stroke"/><path class="fib" d="${d}" fill="url(#${pfx}fib)"/>`;
      return `<g class="m" data-id="${id}">${g}<g ${MIR}>${g}</g></g>`;
    }).join('');
  }

  const OFF = { f: [15, 6], b: [345, 6] };
  const FULL = [0, 0, 660, 900];
  let uid = 0;

  function mount(svg) {
    const pfx = 'sk' + (++uid) + '-';
    svg.setAttribute('viewBox', FULL.join(' '));
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.innerHTML = `<defs>
<linearGradient id="${pfx}bone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e2dee8"/></linearGradient>
<linearGradient id="${pfx}musc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fd4980"/><stop offset="1" stop-color="#e0336d"/></linearGradient>
<pattern id="${pfx}fib" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(78)"><line x1="0" y1="0" x2="0" y2="5" stroke="#161616" stroke-width="1" stroke-opacity=".35"/></pattern></defs>
<g class="view" data-v="f" transform="translate(${OFF.f})">${front().map(o => layer(o, pfx)).join('')}${muscles('f', pfx)}<text class="vlab" x="150" y="878">Vue de face</text></g>
<g class="view" data-v="b" transform="translate(${OFF.b})">${back().map(o => layer(o, pfx)).join('')}${muscles('b', pfx)}<text class="vlab" x="150" y="878">Vue de dos</text></g>`;
  }

  function tween(svg, to, animate) {
    const from = (svg.getAttribute('viewBox') || FULL.join(' ')).split(/\s+/).map(Number);
    cancelAnimationFrame(svg._raf);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || reduce) { svg.setAttribute('viewBox', to.join(' ')); return; }
    const t0 = performance.now(), D = 500;
    const step = t => {
      let k = Math.min(1, (t - t0) / D); k = 1 - Math.pow(1 - k, 3);
      svg.setAttribute('viewBox', from.map((v, j) => (v + (to[j] - v) * k).toFixed(2)).join(' '));
      if (k < 1) svg._raf = requestAnimationFrame(step);
    };
    svg._raf = requestAnimationFrame(step);
  }

  /* muscle = { id, v: 'f'|'b', crop: [x, y, w, h] } ; full = squelette entier */
  function show(svg, muscle, full, animate) {
    svg.querySelectorAll('.m').forEach(g => g.classList.toggle('on', g.dataset.id === muscle.id));
    svg.querySelectorAll('.view').forEach(v => v.classList.toggle('dim', full && !SHAPES[muscle.id][v.dataset.v]));
    svg.querySelectorAll('.vlab').forEach(t => t.style.display = full ? '' : 'none');
    const o = OFF[muscle.v], c = muscle.crop;
    tween(svg, full ? FULL : [c[0] + o[0], c[1] + o[1], c[2], c[3]], animate);
  }

  window.Skeleton = { mount, show };
})();
