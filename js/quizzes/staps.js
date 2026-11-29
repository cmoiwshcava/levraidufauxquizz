/* Quiz STAPS : reconnaître 6 muscles sur le squelette.
   Chaque quiz s'enregistre dans window.QUIZZES avec la même interface :
   count, prompt, mount(el), show(el, i, full, animate), check(i, texte), answer(i). */
(function () {
  const MUSCLES = [
    { id: 'deltoide', name: 'Deltoïde', v: 'f', crop: [36, 104, 228, 196],
      acc: ['deltoide', 'deltoides', 'delto', 'deltoide anterieur', 'deltoide moyen', 'deltoide posterieur'] },
    { id: 'biceps', name: 'Biceps brachial', v: 'f', crop: [22, 138, 256, 250],
      acc: ['biceps brachial', 'biceps', 'biceps du bras', 'biceps brachii'] },
    { id: 'quadri', name: 'Quadriceps fémoral', v: 'f', crop: [44, 356, 212, 296],
      acc: ['quadriceps', 'quadriceps femoral', 'quadri', 'quadris', 'quadriceps crural', 'quadriceps femoris', 'quadricep'] },
    { id: 'triceps', name: 'Triceps brachial', v: 'b', crop: [22, 134, 256, 250],
      acc: ['triceps brachial', 'triceps', 'triceps du bras', 'triceps bras', 'triceps brachii'] },
    { id: 'ischio', name: 'Ischio-jambiers', v: 'b', crop: [46, 336, 208, 330],
      acc: ['ischio jambiers', 'ischio jambier', 'ischios jambiers', 'ischiojambiers', 'ischiojambier', 'ischios', 'ischio', 'hamstrings'] },
    { id: 'sural', name: 'Triceps sural', v: 'b', crop: [54, 562, 192, 270],
      acc: ['triceps sural', 'triceps suraux', 'triceps surae'] }
  ];

  const norm = s => {
    let t = ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ') + ' ';
    for (let k = 0; k < 3; k++) t = t.replace(/ (le|la|les|l|du|de|des|d|muscle|muscles|m|un|une|c|est|ce|cest) /g, ' ');
    return t.trim().replace(/\s+/g, ' ');
  };
  const lev = (a, b) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  const tol = s => s.length >= 9 ? 2 : s.length >= 5 ? 1 : 0;
  MUSCLES.forEach(m => { m.accN = m.acc.map(norm); });

  window.QUIZZES = window.QUIZZES || {};
  window.QUIZZES.staps = {
    label: 'STAPS',
    title: 'Reconnais les muscles',
    prompt: 'Quel est ce muscle ?',
    itemLabel: 'Muscle',
    count: MUSCLES.length,
    mount(svg) { window.Skeleton.mount(svg); },
    show(svg, i, full, animate) { window.Skeleton.show(svg, MUSCLES[i], full, animate); },
    answer(i) { return MUSCLES[i].name; },
    /* Bonne réponse : nom exact ou proche (accents, majuscules et petites fautes tolérés). */
    check(i, text) {
      const a = norm(text), m = MUSCLES[i];
      if (!a) return false;
      return m.accN.includes(a) || m.accN.some(x => lev(a, x) <= tol(x));
    }
  };
})();
