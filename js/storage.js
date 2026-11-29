/* Stockage des participations. Trois modes, choisis automatiquement :
   - "claude"   : page publiée sur claude.ai, base de données intégrée à la page ;
   - "firebase" : site hébergé ailleurs (GitHub Pages…) avec une adresse Firebase dans js/config.js ;
   - "local"    : rien de configuré, les réponses restent dans le navigateur de ce PC. */
(function () {
  const cfg = window.QUIZ_CONFIG && window.QUIZ_CONFIG.firebaseUrl;
  const urls = (Array.isArray(cfg) ? cfg : [cfg]).map(u => String(u || '').trim().replace(/\/+$/, '')).filter(Boolean);
  let base = urls[0] || '';
  const clean = id => String(id).replace(/[^a-zA-Z0-9_-]/g, '');

  /* --- local --- */
  const lkey = s => `quiz:${s}:responses`;
  const readLocal = s => { try { return JSON.parse(localStorage.getItem(lkey(s)) || '{}') || {}; } catch (e) { return {}; } };
  const writeLocal = (s, o) => { try { localStorage.setItem(lkey(s), JSON.stringify(o)); } catch (e) { throw new Error('Stockage local indisponible'); } };
  const local = {
    async save(s, rec) { const o = readLocal(s); o[rec.id] = rec; writeLocal(s, o); },
    async list(s) { return Object.values(readLocal(s)); },
    async get(s, id) { return readLocal(s)[id] || null; },
    async reset(s) { writeLocal(s, {}); }
  };

  /* --- Firebase Realtime Database (API REST) --- */
  async function req(method, path, body) {
    const opt = { method };
    if (body !== undefined) { opt.headers = { 'Content-Type': 'application/json' }; opt.body = JSON.stringify(body); }
    const r = await fetch(`${base}/${path}.json`, opt);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  const firebase = {
    async save(s, rec) { await req('PUT', `quiz/${clean(s)}/responses/${clean(rec.id)}`, rec); },
    async list(s) { return Object.values((await req('GET', `quiz/${clean(s)}/responses`)) || {}); },
    async get(s, id) { return req('GET', `quiz/${clean(s)}/responses/${clean(id)}`); },
    async reset(s) { await req('DELETE', `quiz/${clean(s)}/responses`); }
  };

  /* Plusieurs adresses possibles (région inconnue) : on garde la première qui répond vraiment. */
  async function pickFirebase() {
    if (urls.length === 1) return urls[0];
    for (const u of urls) {
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
        const r = await fetch(`${u}/quiz.json?shallow=true`, { signal: ctl.signal });
        clearTimeout(t);
        if (!r.ok) continue;
        const body = await r.json();
        if (body && typeof body === 'object' && 'error' in body) continue;
        return u;
      } catch (e) { /* adresse suivante */ }
    }
    return urls[0];
  }

  /* --- base intégrée de claude.ai --- */
  const viaClaude = db => {
    const col = s => db.collection('responses-' + clean(s));
    return {
      async save(s, rec) { await col(s).doc(clean(rec.id)).set(rec); },
      async list(s) { const snap = await col(s).get(); return snap.docs.map(d => d.data()); },
      async get(s, id) { const snap = await col(s).doc(clean(id)).get(); return snap.exists ? snap.data() : null; },
      async reset(s) { const snap = await col(s).get(); for (const d of snap.docs) await col(s).doc(d.id).delete(); }
    };
  };

  /* Choix du mode, une seule fois. */
  const ready = (async () => {
    if (urls.length) { base = await pickFirebase(); return { mode: 'firebase', impl: firebase }; }
    if (window.claude && typeof window.claude.use === 'function') {
      try {
        const db = await Promise.race([window.claude.use('db'), new Promise(r => setTimeout(() => r(null), 10000))]);
        if (db) return { mode: 'claude', impl: viaClaude(db) };
      } catch (e) { /* on bascule en local */ }
    }
    return { mode: 'local', impl: local };
  })();

  const sortRecs = a => a.filter(r => r && typeof r === 'object')
    .sort((x, y) => String(x.savedAt).localeCompare(String(y.savedAt)));

  window.Store = {
    async mode() { return (await ready).mode; },
    async save(s, rec) { return (await ready).impl.save(s, rec); },
    async list(s) { return sortRecs(await (await ready).impl.list(s)); },
    async get(s, id) { return (await ready).impl.get(s, id); },
    async reset(s) { return (await ready).impl.reset(s); }
  };
})();
