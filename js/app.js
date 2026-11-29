/* Navigation du site : matière → prénom → quiz → enregistrement, ou admin → participations → diapo. */
(function () {
  /* Matières proposées. Un jeu devient disponible dès qu'un fichier js/quizzes/<id>.js l'enregistre. */
  const SUBJECTS = [
    { id: 'staps', label: 'STAPS' },
    { id: 'geniebio', label: 'Génie bio' },
    { id: 'ingemedia', label: 'Ingémédia son' }
  ];
  const ADMIN_WORD = 'admin';
  const TEST = !!(window.QUIZ_CONFIG && window.QUIZ_CONFIG.testMode);

  const $ = id => document.getElementById(id);
  const quiz = () => window.QUIZZES[st.subject];
  const st = { subject: null, name: '', answers: [], i: 0, full: false, adminTimer: null,
    slide: { i: 0, full: false, reveal: false, list: [] } };

  /* ---------- outils ---------- */
  function show(id) {
    document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; if (s.id === id) replay(s, 'enter'); });
    if (id !== 'scr-admin') stopAdminRefresh();
    const jury = id === 'scr-admin' || id === 'scr-slides';
    document.body.classList.toggle('jury', jury);
    $('mark-bg').setAttribute('fill', jury || id === 'scr-subject' ? '#fd4980' : '#8858f0');
  }
  function ask(text, yes) {
    return new Promise(resolve => {
      $('modal-text').textContent = text; $('modal-yes').textContent = yes || 'Oui';
      $('modal').hidden = false; $('modal-no').focus();
      const done = v => { $('modal').hidden = true; $('modal-yes').onclick = $('modal-no').onclick = null; resolve(v); };
      $('modal-yes').onclick = () => done(true); $('modal-no').onclick = () => done(false);
    });
  }
  const lockKey = s => `quiz:${s}:lock`;
  const getLock = s => { try { return localStorage.getItem(lockKey(s)); } catch (e) { return null; } };
  const setLock = (s, v) => { try { v ? localStorage.setItem(lockKey(s), v) : localStorage.removeItem(lockKey(s)); } catch (e) {} };
  const newId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const hhmm = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
  const subjectLabel = id => (SUBJECTS.find(s => s.id === id) || {}).label || id;
  const stk = (e, text) => { e.textContent = text; e.dataset.t = text; return e; };
  const sticker = (text, color) => stk(el('span', 'stk' + (color ? ' ' + color : '')), text);
  const replay = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  const item = () => quiz().itemLabel.toLowerCase();
  /* Carte de transition plein écran, façon « manche 1 » : [[texte, couleur], ...] */
  function transition(parts) {
    return new Promise(resolve => {
      const t = $('trans'), box = $('trans-text'); box.textContent = '';
      parts.forEach(([txt, col]) => box.append(sticker(txt, col)));
      t.style.setProperty('--torn', torn());
      t.hidden = false; replay(t, 'go');
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(resolve, reduce ? 0 : 420);
      setTimeout(() => { t.hidden = true; t.classList.remove('go'); }, reduce ? 0 : 1320);
    });
  }
  /* Bords de papier déchiré, différents à chaque transition. */
  function torn() {
    const top = [], bot = [];
    for (let x = 0; x <= 100; x += 1.6) {
      top.push(`${x.toFixed(1)}% ${(Math.random() * 1.6).toFixed(2)}%`);
      bot.push(`${(100 - x).toFixed(1)}% ${(98.4 + Math.random() * 1.6).toFixed(2)}%`);
    }
    return `polygon(${top.concat(bot).join(',')})`;
  }

  /* ---------- 1. matière ---------- */
  function renderSubjects() {
    const box = $('subjects'); box.textContent = '';
    for (const s of SUBJECTS) {
      const ok = !!(window.QUIZZES && window.QUIZZES[s.id]);
      const b = el('button', 'choice'); b.type = 'button'; b.disabled = !ok;
      b.append(el('span', null, s.label));
      if (!ok) b.append(el('small', null, 'bientôt'));
      b.addEventListener('click', () => pickSubject(s.id));
      box.append(b);
    }
  }
  async function pickSubject(id) {
    st.subject = id;
    const lock = getLock(id);
    if (lock && !TEST && location.hash !== '#admin') {
      try {
        if (await Store.get(id, lock)) { show('scr-thanks'); return; }
        setLock(id, null); // l'admin a réinitialisé : ce PC peut rejouer
      } catch (e) { show('scr-thanks'); return; }
    }
    $('name-subject').textContent = subjectLabel(id);
    $('name-input').value = ''; $('name-msg').textContent = '';
    show('scr-name'); $('name-input').focus();
  }

  /* ---------- 2. prénom ---------- */
  $('name-form').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('name-input').value.trim().replace(/\s+/g, ' ');
    if (!v) { $('name-msg').textContent = 'Écris ton prénom pour commencer.'; return; }
    if (v.toLowerCase() === ADMIN_WORD) { openAdmin(); return; }
    st.name = v; st.answers = Array(quiz().count).fill(''); st.i = 0; st.full = false;
    transition([["c'est", ''], ['parti !', 'purple']]).then(() => { show('scr-quiz'); renderQuestion(false); $('q-input').focus(); });
  });
  $('name-back').addEventListener('click', () => show('scr-subject'));

  /* ---------- 3. quiz ---------- */
  let mountedQ = false;
  function renderQuestion(animate) {
    const q = quiz(), n = q.count;
    if (!mountedQ) { q.mount($('q-svg')); mountedQ = true; }
    stk($('q-who'), st.name);
    $('q-count').textContent = `${st.i + 1} / ${n}`;
    $('q-num').textContent = `${item()} ${st.i + 1} sur ${n}`;
    stk($('q-prompt'), q.prompt.toLowerCase());
    $('q-input').value = st.answers[st.i];
    $('q-prev').disabled = st.i === 0;
    $('q-next').textContent = st.i === n - 1 ? 'terminer' : 'suivant';
    $('q-full').textContent = st.full ? 'revenir au zoom' : 'voir le squelette entier';
    const steps = $('q-steps'); steps.textContent = '';
    for (let k = 0; k < n; k++) steps.append(el('i', k === st.i ? 'cur' : st.answers[k].trim() ? 'done' : ''));
    q.show($('q-svg'), st.i, st.full, animate);
  }
  function goQuestion(k) { st.i = k; st.full = false; renderQuestion(true); replay($('q-stage'), 'slap'); $('q-input').focus(); }
  $('q-input').addEventListener('input', () => {
    st.answers[st.i] = $('q-input').value;
    const dot = $('q-steps').children[st.i]; if (dot) dot.className = 'cur';
  });
  $('q-form').addEventListener('submit', e => { e.preventDefault(); $('q-next').click(); });
  $('q-next').addEventListener('click', () => { if (st.i < quiz().count - 1) goQuestion(st.i + 1); else openReview(); });
  $('q-prev').addEventListener('click', () => { if (st.i > 0) goQuestion(st.i - 1); });
  $('q-full').addEventListener('click', () => { st.full = !st.full; renderQuestion(true); });
  $('q-cancel').addEventListener('click', async () => {
    if (await ask('Annuler le quiz ? Tes réponses seront effacées.', 'oui, annuler')) { st.answers = []; show('scr-subject'); }
    else $('q-input').focus();
  });

  /* ---------- 4. relecture + enregistrement ---------- */
  function openReview() {
    const q = quiz(), list = $('review-list'); list.textContent = '';
    st.answers.forEach((a, k) => {
      const li = el('li'); li.append(el('span', null, `${item()} ${k + 1}`));
      const t = a.trim(); li.append(el('span', t ? '' : 'empty', t || 'pas de réponse'));
      list.append(li);
    });
    const empty = st.answers.filter(a => !a.trim()).length;
    $('review-msg').textContent = empty ? `Il te manque ${empty} réponse${empty > 1 ? 's' : ''}. Tu peux revenir en arrière ou enregistrer quand même.` : '';
    $('review-save').disabled = false; $('review-save').textContent = 'enregistrer';
    show('scr-review');
  }
  $('review-back').addEventListener('click', () => { show('scr-quiz'); goQuestion(quiz().count - 1); });
  $('review-save').addEventListener('click', async () => {
    const b = $('review-save'); b.disabled = true; b.textContent = 'envoi…';
    const rec = { id: newId(), name: st.name, subject: st.subject, answers: st.answers.map(a => a.trim()), savedAt: new Date().toISOString() };
    try {
      await Store.save(st.subject, rec);
      if (!TEST) setLock(st.subject, rec.id);
      show('scr-thanks');
    } catch (e) {
      $('review-msg').textContent = "L'enregistrement n'a pas marché. Vérifie la connexion puis réessaie.";
      b.disabled = false; b.textContent = 'réessayer';
    }
  });

  /* ---------- 6. admin ---------- */
  function stopAdminRefresh() { clearInterval(st.adminTimer); st.adminTimer = null; }
  async function openAdmin() {
    show('scr-admin');
    $('a-subject').textContent = subjectLabel(st.subject).toLowerCase();
    const mode = await Store.mode();
    $('a-mode').textContent = {
      claude: 'Les réponses des autres PC arrivent ici automatiquement.',
      firebase: 'Les réponses des autres PC arrivent ici automatiquement.',
      local: "Mode local : seules les réponses enregistrées sur ce PC apparaissent. Voir le README pour relier les PC."
    }[mode];
    await refreshAdmin();
    stopAdminRefresh(); st.adminTimer = setInterval(refreshAdmin, 4000);
  }
  async function refreshAdmin() {
    let list;
    try { list = await Store.list(st.subject); $('a-msg').textContent = ''; }
    catch (e) { $('a-msg').textContent = 'Impossible de lire les réponses pour le moment.'; return; }
    st.slide.list = list;
    const n = quiz().count, rows = $('a-rows'); rows.textContent = '';
    if (!list.length) {
      const tr = el('tr', 'none'), td = el('td', null, 'Aucune participation pour le moment.'); td.colSpan = 3; tr.append(td); rows.append(tr);
    }
    for (const r of list) {
      const tr = el('tr'), ans = Array.isArray(r.answers) ? r.answers : [];
      tr.append(el('td', null, String(r.name || 'Sans prénom')));
      tr.append(el('td', null, `${ans.filter(a => String(a || '').trim()).length} / ${n}`));
      tr.append(el('td', null, hhmm(r.savedAt)));
      rows.append(tr);
    }
    $('a-launch').disabled = !list.length;
  }
  $('a-reset').addEventListener('click', async () => {
    if (!(await ask('Effacer toutes les participations ? Les PC pourront refaire le quiz.', 'tout effacer'))) return;
    try { await Store.reset(st.subject); await refreshAdmin(); }
    catch (e) { $('a-msg').textContent = "La réinitialisation n'a pas marché. Réessaie."; }
  });
  $('a-launch').addEventListener('click', async () => {
    await refreshAdmin();
    if (!st.slide.list.length) return;
    stopAdminRefresh();
    Object.assign(st.slide, { i: 0, full: false, reveal: false });
    transition([[`${item()} 1`, '']]).then(() => { show('scr-slides'); renderSlide(false); });
  });
  $('a-quit').addEventListener('click', () => { history.replaceState(null, '', location.pathname + location.search); show('scr-subject'); });

  /* ---------- 7. diapo des réponses ---------- */
  let mountedS = false;
  function renderSlide(animate) {
    const q = quiz(), n = q.count, sl = st.slide;
    if (sl.i >= n) return renderScores();
    $('s-grid').hidden = false; $('s-scores').hidden = true;
    if (!mountedS) { q.mount($('s-svg')); mountedS = true; }
    $('s-count').textContent = `${sl.i + 1} / ${n}`;
    $('s-num').textContent = `${item()} ${sl.i + 1} sur ${n}`;
    stk($('s-answer'), sl.reveal ? q.answer(sl.i) : '? ? ?');
    $('s-answer').className = sl.reveal ? 'stk pink' : 'stk';
    $('s-reveal').textContent = sl.reveal ? 'cacher la réponse' : 'démasquer';
    $('s-full').textContent = sl.full ? 'revenir au zoom' : 'voir le squelette entier';
    $('s-prev').disabled = sl.i === 0;
    $('s-next').textContent = sl.i === n - 1 ? 'scores' : 'suivant';
    const ul = $('s-list'); ul.textContent = '';
    for (const r of sl.list) {
      const a = String((Array.isArray(r.answers) ? r.answers[sl.i] : '') || '').trim();
      const li = el('li');
      li.append(el('span', 'who', String(r.name || 'sans prénom')));
      li.append(el('span', a ? 'what' : 'what empty', a || 'pas de réponse'));
      const tag = el('span', 'tag');
      if (sl.reveal) { const ok = q.check(sl.i, a); tag.append(sticker(ok ? 'VRAI' : 'FAUX', ok ? 'pink' : 'purple')); }
      li.append(tag);
      ul.append(li);
    }
    q.show($('s-svg'), sl.i, sl.full, animate);
  }
  function renderScores() {
    const q = quiz(), n = q.count;
    $('s-grid').hidden = true; $('s-scores').hidden = false; $('s-count').textContent = 'fin';
    const rows = st.slide.list.map(r => {
      const ans = Array.isArray(r.answers) ? r.answers : [];
      let s = 0; for (let k = 0; k < n; k++) if (q.check(k, ans[k])) s++;
      return { name: String(r.name || 'Sans prénom'), s };
    }).sort((a, b) => b.s - a.s);
    const ul = $('s-score-list'); ul.textContent = '';
    for (const r of rows) { const li = el('li'); li.append(el('span', 'n', r.name), el('span', 'p', `${r.s} / ${n}`)); ul.append(li); }
  }
  const slideGo = d => {
    const n = quiz().count, k = st.slide.i + d;
    if (k < 0 || k > n) return;
    Object.assign(st.slide, { i: k, reveal: false, full: false });
    if (d > 0) transition(k >= n ? [['les', ''], ['SCORES', 'purple']] : [[`${item()} ${k + 1}`, '']]).then(() => renderSlide(false));
    else { renderSlide(true); replay($('s-stage'), 'slap'); }
  };
  $('s-next').addEventListener('click', () => slideGo(1));
  $('s-prev').addEventListener('click', () => slideGo(-1));
  $('s-prev2').addEventListener('click', () => slideGo(-1));
  $('s-reveal').addEventListener('click', () => {
    st.slide.reveal = !st.slide.reveal;
    if (st.slide.reveal) transition([['démasqué !', '']]).then(() => renderSlide(false));
    else renderSlide(false);
  });
  $('s-full').addEventListener('click', () => { st.slide.full = !st.slide.full; renderSlide(true); });
  const backToAdmin = () => openAdmin();
  $('s-quit').addEventListener('click', backToAdmin);
  $('s-end').addEventListener('click', backToAdmin);
  document.addEventListener('keydown', e => {
    if ($('scr-slides').hidden || !$('modal').hidden) return;
    if (e.key === 'ArrowRight') slideGo(1);
    if (e.key === 'ArrowLeft') slideGo(-1);
  });

  /* Évolution du bruit « papier » : la texture dérive en cercle, mise à jour 15 fois par seconde
     (comme un time remap à 15 i/s), pour un tremblement régulier et discret. */
  (function wobble() {
    const off = document.getElementById('wobble-off');
    if (!off || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    let f = 0;
    setInterval(() => {
      f++;
      const a = f * 0.42;
      off.setAttribute('dx', (6 * Math.cos(a)).toFixed(2));
      off.setAttribute('dy', (6 * Math.sin(a * 0.8)).toFixed(2));
    }, 1000 / 15);
  })();

  renderSubjects();
  show('scr-subject');
})();
