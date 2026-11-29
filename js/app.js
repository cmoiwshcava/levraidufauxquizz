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
    document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== id; });
    if (id !== 'scr-admin') stopAdminRefresh();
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

  /* ---------- 1. matière ---------- */
  function renderSubjects() {
    const box = $('subjects'); box.textContent = '';
    for (const s of SUBJECTS) {
      const ok = !!(window.QUIZZES && window.QUIZZES[s.id]);
      const b = el('button', 'choice'); b.type = 'button'; b.disabled = !ok;
      b.append(el('span', null, s.label));
      if (!ok) b.append(el('small', null, 'Bientôt'));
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
    show('scr-quiz'); renderQuestion(false); $('q-input').focus();
  });
  $('name-back').addEventListener('click', () => show('scr-subject'));

  /* ---------- 3. quiz ---------- */
  let mountedQ = false;
  function renderQuestion(animate) {
    const q = quiz(), n = q.count;
    if (!mountedQ) { q.mount($('q-svg')); mountedQ = true; }
    $('q-who').textContent = `${subjectLabel(st.subject)} · ${st.name}`;
    $('q-count').textContent = `${st.i + 1} / ${n}`;
    $('q-num').textContent = `${q.itemLabel} ${st.i + 1} sur ${n}`;
    $('q-prompt').textContent = q.prompt;
    $('q-input').value = st.answers[st.i];
    $('q-prev').disabled = st.i === 0;
    $('q-next').textContent = st.i === n - 1 ? 'Terminer' : 'Suivant';
    $('q-full').textContent = st.full ? 'Revenir au zoom' : 'Voir le squelette entier';
    const steps = $('q-steps'); steps.textContent = '';
    for (let k = 0; k < n; k++) steps.append(el('i', k === st.i ? 'cur' : st.answers[k].trim() ? 'done' : ''));
    q.show($('q-svg'), st.i, st.full, animate);
  }
  function goQuestion(k) { st.i = k; st.full = false; renderQuestion(true); $('q-input').focus(); }
  $('q-input').addEventListener('input', () => {
    st.answers[st.i] = $('q-input').value;
    const dot = $('q-steps').children[st.i]; if (dot) dot.className = 'cur';
  });
  $('q-form').addEventListener('submit', e => { e.preventDefault(); $('q-next').click(); });
  $('q-next').addEventListener('click', () => { if (st.i < quiz().count - 1) goQuestion(st.i + 1); else openReview(); });
  $('q-prev').addEventListener('click', () => { if (st.i > 0) goQuestion(st.i - 1); });
  $('q-full').addEventListener('click', () => { st.full = !st.full; renderQuestion(true); });
  $('q-cancel').addEventListener('click', async () => {
    if (await ask('Annuler le quiz ? Tes réponses seront effacées.', 'Annuler le quiz')) { st.answers = []; show('scr-subject'); }
    else $('q-input').focus();
  });

  /* ---------- 4. relecture + enregistrement ---------- */
  function openReview() {
    const q = quiz(), list = $('review-list'); list.textContent = '';
    st.answers.forEach((a, k) => {
      const li = el('li'); li.append(el('span', null, `${q.itemLabel} ${k + 1}`));
      const t = a.trim(); li.append(el('span', t ? '' : 'empty', t || 'Pas de réponse'));
      list.append(li);
    });
    const empty = st.answers.filter(a => !a.trim()).length;
    $('review-msg').textContent = empty ? `Il te manque ${empty} réponse${empty > 1 ? 's' : ''}. Tu peux revenir en arrière ou enregistrer quand même.` : '';
    $('review-save').disabled = false; $('review-save').textContent = 'Enregistrer mes réponses';
    show('scr-review');
  }
  $('review-back').addEventListener('click', () => { show('scr-quiz'); goQuestion(quiz().count - 1); });
  $('review-save').addEventListener('click', async () => {
    const b = $('review-save'); b.disabled = true; b.textContent = 'Enregistrement…';
    const rec = { id: newId(), name: st.name, subject: st.subject, answers: st.answers.map(a => a.trim()), savedAt: new Date().toISOString() };
    try {
      await Store.save(st.subject, rec);
      if (!TEST) setLock(st.subject, rec.id);
      show('scr-thanks');
    } catch (e) {
      $('review-msg').textContent = "L'enregistrement n'a pas marché. Vérifie la connexion puis réessaie.";
      b.disabled = false; b.textContent = 'Réessayer';
    }
  });

  /* ---------- 6. admin ---------- */
  function stopAdminRefresh() { clearInterval(st.adminTimer); st.adminTimer = null; }
  async function openAdmin() {
    show('scr-admin');
    $('a-title').textContent = `${subjectLabel(st.subject)} · Administration`;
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
    if (!(await ask('Effacer toutes les participations ? Les PC pourront refaire le quiz.', 'Tout effacer'))) return;
    try { await Store.reset(st.subject); await refreshAdmin(); }
    catch (e) { $('a-msg').textContent = "La réinitialisation n'a pas marché. Réessaie."; }
  });
  $('a-launch').addEventListener('click', async () => {
    await refreshAdmin();
    if (!st.slide.list.length) return;
    stopAdminRefresh();
    Object.assign(st.slide, { i: 0, full: false, reveal: false });
    show('scr-slides'); renderSlide(false);
  });
  $('a-quit').addEventListener('click', () => { history.replaceState(null, '', location.pathname + location.search); show('scr-subject'); });

  /* ---------- 7. diapo des réponses ---------- */
  let mountedS = false;
  function renderSlide(animate) {
    const q = quiz(), n = q.count, sl = st.slide;
    $('s-title').textContent = `${subjectLabel(st.subject)} · Réponses`;
    if (sl.i >= n) return renderScores();
    $('s-grid').hidden = false; $('s-scores').hidden = true;
    if (!mountedS) { q.mount($('s-svg')); mountedS = true; }
    $('s-count').textContent = `${sl.i + 1} / ${n}`;
    $('s-num').textContent = `${q.itemLabel} ${sl.i + 1} sur ${n}`;
    $('s-answer').textContent = sl.reveal ? q.answer(sl.i) : 'Bonne réponse cachée';
    $('s-answer').className = sl.reveal ? 'shown' : '';
    $('s-reveal').textContent = sl.reveal ? 'Cacher la bonne réponse' : 'Afficher la bonne réponse';
    $('s-full').textContent = sl.full ? 'Revenir au zoom' : 'Voir le squelette entier';
    $('s-prev').disabled = sl.i === 0;
    $('s-next').textContent = sl.i === n - 1 ? 'Voir les scores' : 'Suivant';
    const ul = $('s-list'); ul.textContent = '';
    for (const r of sl.list) {
      const a = String((Array.isArray(r.answers) ? r.answers[sl.i] : '') || '').trim();
      const li = el('li', sl.reveal ? (q.check(sl.i, a) ? 'ok' : 'ko') : '');
      li.append(el('span', 'who', String(r.name || 'Sans prénom')));
      li.append(el('span', a ? 'what' : 'what empty', a || 'Pas de réponse'));
      ul.append(li);
    }
    q.show($('s-svg'), sl.i, sl.full, animate);
  }
  function renderScores() {
    const q = quiz(), n = q.count;
    $('s-grid').hidden = true; $('s-scores').hidden = false; $('s-count').textContent = 'Fin';
    const rows = st.slide.list.map(r => {
      const ans = Array.isArray(r.answers) ? r.answers : [];
      let s = 0; for (let k = 0; k < n; k++) if (q.check(k, ans[k])) s++;
      return { name: String(r.name || 'Sans prénom'), s };
    }).sort((a, b) => b.s - a.s);
    const ul = $('s-score-list'); ul.textContent = '';
    for (const r of rows) { const li = el('li'); li.append(el('span', null, r.name), el('span', null, `${r.s} / ${n}`)); ul.append(li); }
  }
  const slideGo = d => {
    const n = quiz().count, k = st.slide.i + d;
    if (k < 0 || k > n) return;
    Object.assign(st.slide, { i: k, reveal: false, full: false }); renderSlide(true);
  };
  $('s-next').addEventListener('click', () => slideGo(1));
  $('s-prev').addEventListener('click', () => slideGo(-1));
  $('s-prev2').addEventListener('click', () => slideGo(-1));
  $('s-reveal').addEventListener('click', () => { st.slide.reveal = !st.slide.reveal; renderSlide(false); });
  $('s-full').addEventListener('click', () => { st.slide.full = !st.slide.full; renderSlide(true); });
  const backToAdmin = () => openAdmin();
  $('s-quit').addEventListener('click', backToAdmin);
  $('s-end').addEventListener('click', backToAdmin);
  document.addEventListener('keydown', e => {
    if ($('scr-slides').hidden || !$('modal').hidden) return;
    if (e.key === 'ArrowRight') slideGo(1);
    if (e.key === 'ArrowLeft') slideGo(-1);
  });

  renderSubjects();
  show('scr-subject');
})();
